# 046 Design

How [requirements.md](requirements.md) is built. **Status:** draft, built from on 2026-12-29 at the wish of the user

## Modules

| File                      | Responsibility                                                                                               |
| ------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `tools/specs/overview.ts` | The text: cards ↔ the part of `ROADMAP.md` between the marks, list of finished specs. No files, no processes |
| `tools/specs/board.ts`    | The board: where it lies, read its cards, make a new one. The only file that knows Backlog.md                |
| `tools/roadmap.ts`        | `npm run roadmap`: board → `ROADMAP.md`                                                                      |
| `tools/board.ts`          | `npm run board -- <folder>`: `ROADMAP.md` → new board                                                        |
| `tools/backlog.ts`        | `npm run backlog -- …`: passes a command to Backlog.md, in the folder of the board                           |
| `tools/new-card.ts`       | `npm run new-card -- NNN`: a card for a spec folder that exists already                                      |
| `tools/card-links.ts`     | `npm run card-links`: links the cards to the results of their finished steps; also run by Backlog.md         |

Backlog.md is a development dependency with a fixed version (`backlog.md` 2.1.1), because its files and its JSON output change quickly.

## Interfaces and data

```ts
type Card = { number: string; title: string; folder: string; column: string; kind: string; waitsFor: string[] };
```

- **Reading the board:** `backlog task list --json`, sorted by column, then by `ordinal`, then by number. `SPEC-062` becomes `062`. The folder is
  the one in `specs/` that starts with the number.
- **Making the board:** `backlog init` in the folder, without agent instructions, without looking at other branches or the remote. Then the columns
  and the kinds are written into `backlog/config.yml`, and one file per card into `backlog/tasks/`. Backlog.md gives out its own numbers, so the files are
  written directly, in a temporary folder beside the target; the cards are read back, and only then the board is moved to its place.
- **Where the board lies:** `board.local.json` in the main working folder, `{ "folder": "/path" }`. The pattern `*.local.json` is ignored by Git already. The
  main working folder is found with `git rev-parse --git-common-dir`, so the commands also work from a worktree.
- **Links of a card (D14, D17):** `onStatusChange` in `backlog/config.yml` runs `tools/card-links.ts` of the main working folder whenever a card is moved, also
  in the browser. Backlog.md locks the card until that command has ended, so it starts a second process, which sets the links right after it and
  tries again for a few seconds. It reads only the moved card.
- **The folder of a spec** is looked up in the worktree first, then in the main working folder: a worktree may be older than the spec.
- **The marks:** `<!-- board: … -->` and `<!-- /board -->` around the open specs, `<!-- finished -->` above the list of finished specs. A line is
  `- [x] [NNN Title](specs/NNN-title/) · kind · waits for NNN, NNN`.
- **A card in "Done":** a line with the date is put below `<!-- finished -->`, if the spec is not linked there yet. The number of the pull request is
  added by hand. The command names the card, so that it can be archived.

## Errors

A message in one sentence, exit code 1, nothing written: no `board.local.json`, no board in the folder, card without a spec folder, two folders with
one number, unknown column, marks missing, a line between the marks that cannot be read, folder already has a board. The texts are checked
completely before the first file is written.

## Testing

- `overview.ts`: cards → text → cards, order, empty columns, finished specs, every error.
- `board.ts` with the real Backlog.md in a temporary folder: make a board, read it, get the same overview; refused if there is a board; a card moved
  with `backlog task edit` shows up in the overview.
- The `ROADMAP.md` of the repo can be read, and each spec in it has a folder.
- Not tested automatically: the browser and two agents. See [manual-test.md](manual-test.md).

## Tasks

- [x] `overview.ts` with tests
- [x] `board.ts` and the three commands with tests
- [x] `ROADMAP.md`: marks, the 23 open specs; ideas without an intent into `FOLLOW-UPS.md`
- [x] Rules: `AGENTS.md`, `CONTRIBUTING.md`, `docs/workflow.md`, `GLOSSARY.md`, `specs/README.md`, templates, output of `new-spec`, ADR 0013
- [x] Make the real board, check it against the old roadmap
