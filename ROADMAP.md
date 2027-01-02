# Roadmap

What is planned, where each spec stands and what is finished. What an entry is about is in its spec
([`intent.md`](specs/README.md) in the folder); entries without a spec on the board are in [BACKLOG.md](BACKLOG.md).

## Open specs

Made from the [board](docs/process/board.md#the-board), as of the last update. A spec is listed under the step that comes next, the first
one in a list has priority. What the steps mean: [board.md](docs/process/board.md#the-board).

<!-- board: made with "npm run roadmap", do not edit by hand -->

### Intent

- [ ] [047 Reading undisturbed](specs/047-reading-undisturbed/) · improvement · waits for 029
- [ ] [062 Permissions](specs/062-permissions/) · feature
- [ ] [029 Read notes from the running app, without the project file](specs/029-read-notes-from-app/) · research
- [ ] [042 Key of tuned pads](specs/042-key-of-tuned-pads/) · improvement
- [ ] [043 True error reasons](specs/043-true-error-reasons/) · improvement
- [ ] [044 Ping diagnosis](specs/044-ping-diagnosis/) · improvement
- [ ] [054 Sound analysis tools](specs/054-sound-analysis-tools/) · research
- [ ] [057 Misleading output](specs/057-misleading-output/) · improvement
- [ ] [058 All tracks at a glance](specs/058-all-tracks-at-a-glance/) · improvement
- [ ] [059 Find the MPC's address](specs/059-find-mpc-address/) · improvement

### Requirements

- [ ] [069 Several clips at once as patterns](specs/069-several-clips-at-once/) · improvement · waits for 056, 066
- [ ] [049 Change notes in clips](specs/049-change-notes-in-clips/) · feature · waits for 048, 051
- [ ] [045 Tidy clips and scenes](specs/045-tidy-clips-and-scenes/) · feature · waits for 062
- [ ] [050 Write automation](specs/050-write-automation/) · feature · waits for 062
- [ ] [053 Learn preset sounds](specs/053-learn-preset-sounds/) · feature · waits for 055
- [ ] [061 Change settings](specs/061-change-settings/) · feature · waits for 060, 062

### Design

- [ ] [055 Plugin database](specs/055-plugin-database/) · feature · waits for 048
- [ ] [066 Take back full history](specs/066-take-back-full-history/) · bug · waits for 048, 056
- [ ] [067 Tempo of the sequence](specs/067-tempo-of-the-sequence/) · improvement
- [ ] [060 Read the mix](specs/060-read-mix/) · feature · waits for 048

### E2E checks

- [ ] [051 Clips by name](specs/051-clips-by-name/) · improvement · waits for 048

### Code review

- [ ] [056 Longer clips with many notes](specs/056-longer-clips/) · improvement · waits for 048

### Pull request

- [ ] [048 Write on every track type](specs/048-write-on-every-track-type/) · improvement

<!-- /board -->

043, 045, 048, 056 and 058 change the same script on the MPC: they can be built in parallel on branches, but are merged and
tried on the device one after the other.

## Finished

<!-- finished -->

- [x] [065 E2e screenshot](specs/065-e2e-screenshot/) (2026-12-30)
- [x] [052 Preset category](specs/052-preset-category/) (2026-12-30)
- [x] [038 End-to-end tests on the device](specs/038-e2e-on-device/) (2026-12-29)
- [x] [040 Research: open questions about the Lua API](specs/040-lua-api-probe/) (2026-12-29)
- [x] [063 Cost of AI work](specs/063-cost-of-ai-work/) (2026-12-29)
- [x] [064 Lua reference 3.11](specs/064-lua-reference-3.11/) (2026-12-29)
- [x] [046 Backlog board](specs/046-backlog-board/) (2026-12-29)
- [x] [005 Hello World: a signed Lua script runs on the MPC](specs/005-script-signing/) · Done (2026-12-11, PR #18)
- [x] [025 Build and sign a Lua script](specs/025-script-build/) · Done (2026-12-11, PR #17)
- [x] [028 Lua API reference](specs/028-lua-api-reference/) · Done (2026-12-12, PR #19)
- [x] [006 Probe: `mpc.exporter`, `project.Save` and reading notes](specs/006-probe-exporter-save/) · Done (research, 2026-12-12)
- [x] ~~[027 Reverse-engineer the export settings from the MPC binary](specs/027-exporter-binary-analysis/)~~ · Closed without a build (2026-12-12), replaced by 028
- [x] [026 Deploy and remove a Lua script](specs/026-script-deploy/) · Done (2026-12-12, PR #20)
- [x] [007 Message channel laptop → Lua script](specs/007-message-channel-to-script/) · Done (2026-12-20, PR #21)
- [x] [008 Write notes into clips](specs/008-write-notes/) · Done (2026-12-20, PR #22)
- [x] [009 Current state via Lua (v3)](specs/009-live-state/) · Done (2026-12-20, PR #24)
- [x] [041 `script install` instead of `script deploy`](specs/041-script-install/) · Done (2026-12-26, PR #26)
- [x] [032 Read the signing salt from the MPC with a command](specs/032-read-salt/) · Closed, replaced by 037 (2026-12-20)
- [x] [037 Scripts without signing, with a reload command](specs/037-scripts-without-signing/) · Done (2026-12-20, PR #23)
- [x] [039 Research: talk to the script over USB MIDI](specs/039-script-over-usb-midi/) · Done (research, 2026-12-20): works; the open points were settled in the hand test of 035
- [x] [035 Faster commands](specs/035-faster-commands/) · Done (2026-12-25, PR #25)
- [x] Rename to `mpc-mate` (2026-12-20, branch `chore/rename-mpc-mate`): `mpc-bridge` was used by others
- [x] [024 Assistant interface](specs/024-assistant-interface/) (2026-12-11, PR #16)
- [x] [023 Device findings](specs/023-device-findings/) (2026-12-11, PR #15)
- [x] [022 Device questions](specs/022-device-questions/) (2026-12-11, no code)
- [x] [021 Length of tuned pads and chop slices](specs/021-tune-and-chop-length/) (2026-12-11, PR #14)
- [x] [020 Cleanup v1.1](specs/020-cleanup-v1.1/) (2026-12-11, PR #13)
- [x] [019 Clip play range](specs/019-clip-play-range/) (2026-12-11, PR #10)
- [x] [017 Sample length and pad settings](specs/017-sample-length-pad-settings/) (2026-12-11, PR #8)
- [x] [016 Narrower queries](specs/016-narrower-queries/) (2026-12-11, PR #7)
- [x] [015 Sounding pitch](specs/015-sounding-pitch/) (2026-12-11, PR #6)
- [x] [004 MCP server](specs/004-mcp-server/) (2026-11-30, PR #3)
- [x] [003 CLI: `fetch` and `list` over SSH](specs/003-cli-fetch-list/) (2026-11-30, PR #2)
- [x] [012 Song model: sequences, arrangement, locators, clip matrix](specs/012-song-model/) (2026-11-29, PR #1)
- [x] [002 Clarify AutoSave behaviour](specs/002-clarify-autosave/) (2026-11-29)

- [x] SSH access to the MPC Live III: firmware `3.10.1.12`, developer mode on, reachable over SSH on the home Wi-Fi
      (not the guest Wi-Fi: client isolation)
- [x] `.xpj` format verified on real projects and documented → [`docs/xpj-format.md`](docs/xpj-format.md);
      "Lead 2" in Berlin-35 confirmed on the device (notes past the clip end do not play)
- [x] Parser + song model (TypeScript) with tests against the sample projects (`src/`, `test/`)
- [x] Text output (`src/render.ts`, `src/theory.ts`): overview with key estimate, notes per bar with chord names,
      drum step grid with pad/sample names
- [x] Local CLI: `overview`, `track`, `tracks` (`src/cli.ts`)

## Ideas

Not on the board until they are taken up.

With a spec folder from earlier:

- [ ] [001 Secure SSH access](BACKLOG.md#001-secure-ssh-access) · before the next trip
- [ ] [010 Mixdown analysis (v4)](BACKLOG.md#010-mixdown-analysis-v4)
- [ ] [011 Performance on the device](BACKLOG.md#011-performance-on-the-device)
- [ ] [013 Content-based naming of clips and scenes](BACKLOG.md#013-content-based-naming-of-clips-and-scenes)
- [ ] [014 Shared notation for ideas](BACKLOG.md#014-shared-notation-for-ideas)
- [ ] [018 Song notes for the assistant](BACKLOG.md#018-song-notes-for-the-assistant)
- [ ] [031 Load test: our changes do not disturb the MPC](BACKLOG.md#031-load-test-our-changes-do-not-disturb-the-mpc) · on hold until the setup of the user suits it (2026-12-26)
- [ ] [033 Copy without samples](BACKLOG.md#033-copy-without-samples)
- [ ] [034 Write sequences](BACKLOG.md#034-write-sequences)
- [ ] [036 Release versions](BACKLOG.md#036-release-versions) · parked until someone else wants to use the tool (2026-12-26)
- [ ] [038 End-to-end tests on the device](BACKLOG.md#038-end-to-end-tests-on-the-device)

Without a spec:

- [ ] [Watch for new MPC versions automatically](BACKLOG.md#watch-for-new-mpc-versions-automatically)
- [ ] [Raspberry Pi next to the MPC](BACKLOG.md#raspberry-pi-next-to-the-mpc)
- [ ] [Search the presets of the MPC](BACKLOG.md#search-the-presets-of-the-mpc)
- [ ] [Category of effect presets](BACKLOG.md#category-of-effect-presets)
- [ ] [History of project states](BACKLOG.md#history-of-project-states)
- [ ] [Server at home, used from phone or tablet](BACKLOG.md#server-at-home-used-from-phone-or-tablet)
- [ ] [Melody candidates from models that generate notes](BACKLOG.md#melody-candidates-from-models-that-generate-notes)
- [ ] [Claude Desktop with the README config](BACKLOG.md#claude-desktop-with-the-readme-config)

Gaps found in daily use:

- [ ] [Operate the screen of the MPC over the network](BACKLOG.md#operate-the-screen-of-the-mpc-over-the-network)
- [ ] [Two processes writing the same copy](BACKLOG.md#two-processes-writing-the-same-copy)

## Follow-ups

Small fixes and untested cases found along the way, done together later. Each names where it came from. Text in
[BACKLOG.md](BACKLOG.md). New entries go under "Unsorted".

### A · Cleanup fixes (no device)

Done in [020](specs/020-cleanup-v1.1/).

### B · Assistant interface (one spec ends with conversation tests)

Texts and repeats done in [024](specs/024-assistant-interface/). The rest is now [051](specs/051-clips-by-name/).

### C · Device questions (research first, then one device session)

Research done 2026-12-11. Settled in [021](specs/021-tune-and-chop-length/), in the device session
[022](specs/022-device-questions/) and built in [023](specs/023-device-findings/); the settled points are under
"Settled" in [BACKLOG.md](BACKLOG.md#settled). Still open:

- [ ] [16 Levels](BACKLOG.md#16-levels)
- [ ] [Scale bug reported to Akai](BACKLOG.md#scale-bug-reported-to-akai)

### Unsorted

- [ ] [Compare a changed clip with the original](BACKLOG.md#compare-a-changed-clip-with-the-original)
- [ ] [Change notes in Arrange clips](BACKLOG.md#change-notes-in-arrange-clips)
- [ ] [Save and current project through the Lua API](BACKLOG.md#save-and-current-project-through-the-lua-api)
- [ ] [When the user reads the code, and when not](BACKLOG.md#when-the-user-reads-the-code-and-when-not)
- [ ] [Split src/source.ts](BACKLOG.md#split-srcsourcets)
- [ ] [Gather the texts of the tool in one place](BACKLOG.md#gather-the-texts-of-the-tool-in-one-place)
- [ ] [Launchers](BACKLOG.md#launchers)
- [ ] [SDK: a clip with its own time signature](BACKLOG.md#sdk-a-clip-with-its-own-time-signature)
- [ ] [SDK: hidden backup folder while the MPC saves](BACKLOG.md#sdk-hidden-backup-folder-while-the-mpc-saves)
- [ ] [SDK: sliceInfo End is exclusive](BACKLOG.md#sdk-sliceinfo-end-is-exclusive)
- [ ] [hoistLegends finds grids by their line text](BACKLOG.md#hoistlegends-finds-grids-by-their-line-text)
- [ ] [Chop slice with End not after Start](BACKLOG.md#chop-slice-with-end-not-after-start)
- [ ] [Chop slices on the device: manual test 3 of 021](BACKLOG.md#chop-slices-on-the-device-manual-test-3-of-021)
- [ ] [Note Off pad cut at the loop end](BACKLOG.md#note-off-pad-cut-at-the-loop-end)
- [ ] [Notes past the end of a clip with loop off](BACKLOG.md#notes-past-the-end-of-a-clip-with-loop-off)
- [ ] [Ratchets on a note cut at the loop end](BACKLOG.md#ratchets-on-a-note-cut-at-the-loop-end)
- [ ] [Scales not saved one by one in 022](BACKLOG.md#scales-not-saved-one-by-one-in-022)
- [ ] [script install restart: what it does not notice](BACKLOG.md#script-install-restart-what-it-does-not-notice)
- [ ] [Formatter for the Lua code](BACKLOG.md#formatter-for-the-lua-code)
- [ ] [A card taken again without a note can be released by the hook](BACKLOG.md#a-card-taken-again-without-a-note-can-be-released-by-the-hook)
- [ ] [A fresh session for every approval](BACKLOG.md#a-fresh-session-for-every-approval)
- [ ] [script install with source and target](BACKLOG.md#script-install-with-source-and-target)
- [ ] [A copy takes away the warning about unsaved changes](BACKLOG.md#a-copy-takes-away-the-warning-about-unsaved-changes)
- [ ] [Presets with a space at the end of the name](BACKLOG.md#presets-with-a-space-at-the-end-of-the-name)
- [ ] [The first tap on the menu button sometimes has no effect](BACKLOG.md#the-first-tap-on-the-menu-button-sometimes-has-no-effect)
- [ ] [The Screen group relies on what the MPC remembers of its screen](BACKLOG.md#the-screen-group-relies-on-what-the-mpc-remembers-of-its-screen)

## Under observation

Not settled by a single test: watched during normal use and tested on purpose. An entry leaves the list with a finding
(→ Follow-ups or a spec) or when it is ruled out.

- [ ] [Touchscreen lag](BACKLOG.md#touchscreen-lag)
- [ ] [Clip ranges shown as unknown](BACKLOG.md#clip-ranges-shown-as-unknown)
- [ ] [list with a second external drive](BACKLOG.md#list-with-a-second-external-drive)

## Radar

Things for some day, without a task: [Radar](BACKLOG.md#radar) in the follow-ups.

## Settled follow-ups

- [x] [Notes across a range boundary](BACKLOG.md#notes-across-a-range-boundary)
- [x] [Scales the MPC does not save](BACKLOG.md#scales-the-mpc-does-not-save)
- [x] [Note Off with Pad Loop](BACKLOG.md#note-off-with-pad-loop)
- [x] [Polyphony 1](BACKLOG.md#polyphony-1)
- [x] [Official SDK compared with our docs](BACKLOG.md#official-sdk-compared-with-our-docs)
- [x] [Two tracks with the same name](BACKLOG.md#two-tracks-with-the-same-name)
- [x] [After the update to 3.11](BACKLOG.md#after-the-update-to-311)
- [x] [030 Own list of Lua names](BACKLOG.md#030-own-list-of-lua-names) · dropped, D2 of 064
- [x] [Lua reference still lists the names of 3.10](BACKLOG.md#lua-reference-still-lists-the-names-of-310) · Done with 064
