/**
 * The category of each instrument preset: it is in the file name of the preset (`005-Bass-Dim Dog.xpl`), so the preset
 * folders on the MPC are listed for the plugins of the song and compared with name and number from the project file.
 */
import { loadConfig } from "./config.ts";
import { DEVICE_ROOTS, type DeviceRoots } from "./device.ts";
import { FetchFailure, localError } from "./errors.ts";
import { describeError } from "./messages.ts";
import type { PluginInfo, Project, Track } from "./model.ts";
import type { Deps, ResolvedSource } from "./source.ts";
import { shellQuote, ssh } from "./ssh.ts";

export interface PresetRoots {
  /** Folders that hold `<plugin>/Presets`; `*` in a root is expanded on the MPC. */
  factory: string[];
  /** Holds `<plugin>/Preset Banks/<bank>`. */
  expansions: string;
  /** Folders that hold `<plugin>` with the presets the user saved. */
  user: string[];
}

export function presetRoots(roots: DeviceRoots = DEVICE_ROOTS): PresetRoots {
  return {
    factory: ["/usr/share/Akai/Content/Synths", "/synths/Synths", `${roots.nvme}/Synths`, `${roots.media}/*/Synths`],
    expansions: `${roots.nvme}/Plugin Expansions`,
    user: [`${roots.nvme}/MPC Documents/Plugin Presets/Instruments`, `${roots.media}/*/Plugin Presets/Instruments`],
  };
}

/** The folder name of a plugin. */
export function pluginFolder(p: Pick<PluginInfo, "maker" | "format" | "name">): string {
  return `${p.maker} - ${p.format} - ${p.name.replaceAll(":", "")}`;
}

/** Quoted, except `*`, which the shell has to expand. */
const glob = (path: string) => path.split("*").map(shellQuote).join("*");

/** Lists the preset files of these plugins, read-only; `END` shows that the output is complete. */
export function presetScript(plugins: readonly string[], roots: PresetRoots = presetRoots()): string {
  const calls = plugins.flatMap((plugin) => {
    const p = shellQuote(plugin);
    const under = (kind: string, root: string, rest: string) => `list ${kind} ${p} ${glob(root)}/${p}${rest}`;
    return [
      ...roots.factory.map((r) => under("FACTORY", r, "/Presets")),
      under("BANK", roots.expansions, "/'Preset Banks'/*"),
      ...roots.user.map((r) => under("USER", r, "")),
    ];
  });
  return String.raw`list() {
  kind=$1
  plugin=$2
  shift 2
  for d in "$@"; do
    [ -d "$d" ] || continue
    [ -r "$d" ] || { echo "cannot read $d" >&2; exit 1; }
    printf 'DIR\t%s\t%s\t%s\n' "$kind" "$plugin" "$d"
    for f in "$d"/*.xpl; do
      [ -f "$f" ] && printf 'XPL\t%s\n' "${"${f##*/}"}"
    done
  done
}
${calls.join("\n")}
echo END
`;
}

export interface PresetFolder {
  kind: "FACTORY" | "BANK" | "USER";
  plugin: string;
  path: string;
  files: string[];
}

/** `undefined` if the output was cut off. */
export function parsePresetListing(out: string): PresetFolder[] | undefined {
  const lines = out.split("\n");
  if (!lines.includes("END")) return undefined;
  const folders: PresetFolder[] = [];
  for (const line of lines) {
    const [tag, ...rest] = line.split("\t");
    if (tag === "DIR") {
      const [kind, plugin, path] = rest as [PresetFolder["kind"], string, string];
      folders.push({ kind, plugin, path, files: [] });
    } else if (tag === "XPL") folders.at(-1)?.files.push(rest.join("\t"));
  }
  return folders;
}

const byCode = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const stem = (file: string) => file.replace(/\.xpl$/, "");

/** The category in a file name, `""` without one, `undefined` if the file is not of this preset. */
export function categoryIn(file: string, preset: string): string | undefined {
  const rest = stem(file).replace(/^\d+-/, "");
  if (rest === preset) return "";
  return rest.endsWith(`-${preset}`) ? rest.slice(0, -preset.length - 1) : undefined;
}

export type Collision = "found" | "unclear" | "missing";

export interface Found {
  /** What follows the word "category". */
  category: string;
  /** Set if number and name did not lead to the same file. */
  collision?: Collision;
}

const orList = (names: readonly string[]) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`;

/** The categories of these files for the preset, each once, without `Preview`. */
function categoriesOf(files: readonly string[], preset: string): string[] {
  const all = files.map((f) => categoryIn(f, preset)).filter((c): c is string => !!c && c !== "Preview");
  return [...new Set(all)];
}

const assumed = (files: readonly string[], preset: string): string => {
  const names = categoriesOf(files, preset);
  return names.length ? `, probably ${orList(names)}` : "";
};

/** `folders` are those of one plugin; `preset` and `number` are what the project stores. */
export function findCategory(folders: readonly PresetFolder[], preset: string, number: number | undefined): Found {
  const sorted = (f: PresetFolder) => [...f.files].sort((a, b) => byCode(stem(a), stem(b)));
  const factory = folders.filter((f) => f.kind === "FACTORY");
  const banks = folders.filter((f) => f.kind === "BANK").sort((a, b) => byCode(a.path, b.path));
  const factoryFiles = factory.flatMap(sorted);
  const bankFiles = banks.flatMap(sorted);
  const userFiles = folders.filter((f) => f.kind === "USER").flatMap(sorted);
  const ofFactory = [...factoryFiles, ...bankFiles];

  // a file of the user is `<name>.xpl`, without a number or category: a hyphen belongs to the name
  const asUser = userFiles.filter((f) => stem(f) === preset);
  const others = ofFactory.filter((f) => categoryIn(f, preset) !== undefined);
  const userFound = (): string => {
    const names = categoriesOf(others, preset);
    return names.length ? `User, probably ${orList(names)} (same name)` : "User";
  };

  // without exactly one factory folder the numbers mean nothing
  if (factory.length === 1 && number !== undefined) {
    const file = ofFactory[number];
    if (file !== undefined) {
      const category = categoryIn(file, preset);
      if (category !== undefined) return { category: category || "unknown" };
    } else if (number >= ofFactory.length && asUser.length) return { category: userFound() };
  }

  const matches = [...others, ...asUser];
  if (matches.length === 1) {
    const category = asUser.length ? "User" : categoryIn(matches[0]!, preset) || "unknown";
    return { category, collision: "found" };
  }
  if (matches.length === 0) return { category: "unknown", collision: "missing" };
  const probably = assumed(others, preset);
  return { category: `unknown${probably && `${probably} (same name)`}`, collision: "unclear" };
}

/** The one line about presets whose number did not fit; `undefined` without any. */
export function collisionLine(
  collisions: readonly { preset: string; plugin: string; how: Collision }[],
): string | undefined {
  if (!collisions.length) return undefined;
  const text: Record<Collision, string> = {
    found: "found again by its name",
    unclear: "not clear, several have this name",
    missing: "not found",
  };
  const list = collisions.map((c) => `"${c.preset}" (${c.plugin}) ${text[c.how]}`);
  return `Preset numbers do not fit the MPC (new expansion?): ${list.join("; ")}.`;
}

/** Tracks with a preset of an instrument plugin. */
const looked = (project: Project): Track[] =>
  project.tracks.filter((t) => t.plugin?.isInstrument && t.plugin.preset !== undefined);

/** A copy of the project with the categories; the parsed project stays untouched. */
export function withCategories(project: Project, folders: readonly PresetFolder[]): Project {
  const collisions = new Map<string, { preset: string; plugin: string; how: Collision }>();
  const found = new Map<Track, Track>();
  for (const track of looked(project)) {
    const plugin = track.plugin!;
    const folder = pluginFolder(plugin);
    const r = findCategory(
      folders.filter((f) => f.plugin === folder),
      plugin.preset!,
      plugin.presetNumber,
    );
    if (r.collision)
      collisions.set(`${folder}\0${plugin.preset}`, {
        preset: plugin.preset!,
        plugin: plugin.name,
        how: r.collision,
      });
    found.set(track, { ...track, plugin: { ...plugin, category: r.category } });
  }
  const notice = collisionLine([...collisions.values()]);
  return {
    ...project,
    tracks: project.tracks.map((t) => found.get(t) ?? t),
    ...(notice && { presetNotice: notice }),
  };
}

const notRead = (project: Project, reason: string): Project => ({
  ...project,
  presetNotice: `Preset categories not read: ${reason}.`,
});

/**
 * The project with its preset categories, asked from the MPC on every call. Never throws: a local file is not looked
 * up, and a failure is said in `presetNotice`.
 */
export async function loadPresetCategories(source: ResolvedSource, deps: Deps, project: Project): Promise<Project> {
  const plugins = [...new Set(looked(project).map((t) => pluginFolder(t.plugin!)))];
  if (!plugins.length) return project;
  if (source.samples.kind === "local") return notRead(project, "local file");
  try {
    const out = await ssh(deps.run, loadConfig(deps.env), ["sh", "-s"], presetScript(plugins));
    const folders = parsePresetListing(out.toString("utf8"));
    if (!folders) return notRead(project, "the list of preset files was cut off");
    return withCategories(project, folders);
  } catch (err) {
    const known = err instanceof FetchFailure ? err.error : localError(err);
    const reason =
      known?.kind === "offline"
        ? "the MPC does not answer"
        : known
          ? describeError(known, "cli").message
          : (err as Error).message;
    return notRead(project, reason.split("\n")[0]!.replace(/[.\s]+$/, ""));
  }
}
