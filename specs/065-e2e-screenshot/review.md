# 065 E2e screenshot: AI review

What a second AI found in the code. The kinds are explained in "Findings of the AI review" in `docs/process/build.md`.

| Date       | Model | Reviewed                                                                                 | Important | Small | Dropped | Missed |
| ---------- | ----- | ---------------------------------------------------------------------------------------- | --------- | ----- | ------- | ------ |
| 2026-12-30 | Opus  | part 1, connecting and starting (`b589101`, from `b2b030a` only `whole.ts` and `run.ts`) | 0         | 7     | 3       | 0      |

## Part 1: connecting and starting

Compared with the state of the branch at `8692ba2`. The tests were not run again as a whole; nothing was run on the MPC.

### Important

None.

### Small

All open.

1. **Some reasons do not say what to do.** The requirements ask for the reason and what to do. A closed port ends with `connect ECONNREFUSED`, a
   connection that breaks off with `the MPC closed it`, a missing answer with only `no hello from the MPC`, and missing picture or sound with only the time limit
   (`reason` in `ready.ts`). Seen by running the check against a closed port and made-up servers. Proposal: one sentence of advice for `closed` and one for `timeout`.
2. **A single line of another kind in `.env` counts as the password.** `OTHER=1`, `export MPC_SCREEN_PASSWORD=abc` and `MPC_SCREEN_PASSWORD = abc` are each taken
   as a whole (tried with `findPassword`). The MPC then refuses the login, and in a worktree the `.env` of the main folder is not asked. It follows the wording of
   the design; proposal: allow `export` and spaces around `=`, and do not take a line that looks like `NAME=…` for another name as the password.
3. **The run does get the password if it comes from the environment.** `tools/e2e.ts` passes `process.env` on as `deps.env`, although its comment and the design say that the
   run never gets it. No place was found that prints it. Proposal: take the variable out of the environment that is passed on.
4. **Three gaps in `npm test`.** Without the refilling of the low colour bits, and without the check whether the MPC knows the password, all 12 tests of `test/e2e-screen.test.ts`
   stay green (both tried in a copy). The row "port closed" of the table has no test, only the connection that breaks off.
5. **`whole.ts` shows the output of the run with the wrong password before it searches it**, and without blanking out the right password as in the second run. If the
   variable were ignored one day, a password in the output would be on the screen before the check fails. Proposal: search first, then show.
6. **An MPC without a password gets a misleading reason.** Such an MPC accepts every login, but its answer does not fit the password given, so the run ends with
   "no connection to the screen … what answers does not know the password". That it does not start is decided; the message should say that a password has to be set on the MPC.
   Read from the protocol description (bit 0 of `flags` in the hello, which the client ignores), not tried.
7. **How to set up the password is written only in the error message and the spec.** The section "End-to-end test" in `docs/process/build.md` names neither
   `MPC_SCREEN_PASSWORD` nor `.env`, and does not mention `tools/e2e/whole.ts`.

### Dropped

- **Between the look and the safety copy there is now the check of the screen, so the MPC may have changed meanwhile.** The script refuses to save while the MPC
  plays or records, and before loading the open project is compared again. What remains is a copy under the name of the project before, and the order is the one of the design.
- **A connection closed before the hello does not count as a refused login.** In which form the MPC refuses during its block is unknown, and the design says so.
- **Comments name decisions such as `065/D11`, although code should not refer to the docs.** The code of 038 does the same throughout; not a matter of this part.

### Missed

None so far.
