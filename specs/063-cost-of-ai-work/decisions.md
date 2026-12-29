# 063 Cost of AI work: decisions

One entry per decision, numbered D1, D2, … and never renumbered: other files refer to them (`063/D1`).

## Challenge

- **Is it worth it?** First count on 2026-12-29, all work since 2026-11-28, weighted with the public prices per token: long conversations
  83 %, code reviews with the reviews of their fixes 9 %, building and fixing by agents 4 %, requirements reviews 2 %. Reviews alone are
  the smaller lever.
- **Why are the conversations expensive?** At every step the whole conversation so far is read again, on average 198,000 tokens. Two thirds of
  all that is read falls into the time when a conversation is already longer than 200,000 tokens.
- **What fills them?** Counted in characters, without the hidden thinking of the model: output of commands about 39 %, the commands
  themselves 18 %, answers to the user 8 %. A tenth of the outputs makes up more than half of their volume.
- **Another clean way that costs less?** Habits first, the script second: a new conversation per spec or topic, and only the needed part of a
  file or output. Both need no code. Without the count we would not know whether they help.
- **Shorter answers, shorter files?** (idea of the user) Both bring little: answers are 8 % of the content, files with rules at most 5 %, our
  own docs about 2 %. How the assistant reads matters more than how long the files are.
- **If we do nothing?** The work goes on, but large specs like 035 cost more after the build than the build itself.
- **Risk:** a shorter memory can make the assistant forget a decision. So what was decided has to be in the files before a conversation ends,
  and the findings that a review missed are counted along with the cost.
- **Conflicts with something we decided?** None. Takes up the follow-up "Smaller reviews" and builds on `review.md` (046/D17).

## D1 Three habits for reading, at once and without a build

- **Decided:** a new conversation per spec or topic; search first and read only that place; read nothing twice. They stand in `AGENTS.md` (user,
  2026-12-29).
- **Instead of:** splitting or shortening `CONTRIBUTING.md` and the docs.
- **Because:** the habits work on the largest part, and everything may still be read where it is needed.
- **Consequence:** the count has to show whether they help, and the missed findings whether something is overlooked.

## D2 A language server instead of a map of the code

- **Decided:** the official plugins of Claude Code for TypeScript and Lua (`typescript-lsp`, `lua-lsp`), which find definitions, uses and callers
  (user, 2026-12-29).
- **Instead of:** a map made by a script of our own, or a graph of the code in a database (CodeGraph, codebase-memory-mcp).
- **Because:** it works on the code as it is, so nothing has to be kept up to date, and it grows with the project. In a
  [study by its author](https://arxiv.org/abs/2603.27277) a graph needed ten times fewer tokens, but its answers were worse (83 % against 92 %). No
  independent comparison for a project of our size was found.
- **Consequence:** the rule in `AGENTS.md` is needed, because agents tend not to use such a tool by themselves: in
  [another study](https://arxiv.org/abs/2602.20048) 58 % of the runs did not. How much it saves here is not measured yet. Looked at
  again if the project becomes much larger.

## D3 The model follows the kind of work, also in the conversation itself

- **Decided:** Opus for challenging, grilling, design, hard bugs and the code review; Sonnet for the build, the requirements review and conversations
  about board, status, docs, Git, manual tests and small fixes; Haiku for the spec check and for searching in an agent. The list is under
  "Models" in `CONTRIBUTING.md` (user, 2026-12-29).
- **Instead of:** Opus for nearly every conversation; Sonnet for the code review as well; `opusplan`, which switches the model in the middle.
- **Because:** conversations with Opus are 264 of 462 dollars, and Sonnet costs half per token. Sonnet for the code review would save only about
  4 % and let the model that built the code check it. In a [test by CodeRabbit](https://coderabbit.ai/blog/claude-opus-sonnet-5-6-code-review) Sonnet 5.6 found
  70 % of the known mistakes, Opus 5.6 74 % (medium effort).
- **Consequence:** at most 29 % less, if every conversation ran on Sonnet; the real saving is smaller and not measured yet. Whoever starts a
  conversation has to choose the model.

## D4 The card says which spec and which step a conversation counts for

- **Decided:** from the moment the assistant takes a card until it gives it back or takes another one, the conversation counts for that spec. The
  step is the column in which the card lies at that time. Agents count for the stretch of conversation that started them. Everything without a
  card is shown as "no spec" (user, 2026-12-29).
- **Instead of:** assigning whole conversations; guessing from the branch or from the file names in the commands.
- **Because:** nearly every long conversation touches several specs, the branch was not recorded before 2026-12-27, and specs are written on
  `main` anyway. Taking the card first is a rule already, and both the command and the change of column are recorded with their time.
- **Consequence:** needs the board (046). Work before the board cannot be split by spec and step. An idea thrown in while a card is held counts
  for that card. The share of "no spec" is always shown: if it is large, the count is worth little.

## D5 Cost per step in dollars in the process log; the script stays private

- **Decided:** the process log shows for each step of a spec what it cost, in dollars at list prices, and how many runs it took. The script and the
  measurements per period stay outside this repo (user, 2026-12-29).
- **Instead of:** keeping everything private; tokens; euros.
- **Because:** cost says something only next to what the step brought, and that stands in the process log. A token costs a different amount
  depending on the model and on whether it is read, cached or written; dollars make that one number. Euros would need an exchange rate and look
  like a bill. The script reads local logs and fits only our folders.
- **Consequence:** the dollars are a weight for comparing, not what is paid. The prices of 2026-12-29 stay fixed and only new models are added, so
  that old and new numbers can be compared. No times and no content of conversations are published.

## D6 Counted at the end of each step, by the assistant

- **Decided:** before the assistant moves a card on, it counts the step that ends and saves the number. If the step cost more than twice its
  average, it tells the user, with the likely reason, and the user says whether it was worth it. The answer and the saved numbers go into the process
  log before the pull request (user, 2026-12-29).
- **Instead of:** counting once at the end of the spec; a hook that counts after every answer.
- **Because:** right after a step everybody still knows what happened, and the local logs are not kept forever. A hook would run all the
  time, although only the end of a step matters.
- **Consequence:** the message comes after the money is spent; there is no hard limit (see the intent). If the count was forgotten, or the user moved
  the card, it is made up for at the next step, at the latest when the process log is written.

## D7 The average of the same step, from three values on

- **Decided:** a step is compared with the average of the last ten values of the same step from other specs. Alerts start when there are three such
  values, and never for a step below 2 dollars (user, 2026-12-29).
- **Instead of:** starting with the numbers of December 2026; taking the size of the spec out of the comparison.
- **Because:** the numbers of December hold only the agents, not the conversation around them, so every new step would look too expensive. Ten
  values let old, expensive ones drop out when the work gets cheaper. Without a lower limit a step of 0.50 instead of 0.20 dollars would raise an
  alert.
- **Consequence:** no alerts for the first three specs, some false ones after that. Large specs raise one more often; "it was large" is a
  valid answer, and often a sign that the spec should have been split. The 2 dollars are a guess and are looked at again after the first specs.

## D8 The goal of 130,000 tokens stays, measured over a period

- **Decided:** the average context per call of the model stays below 130,000 tokens, measured over all conversations since 2026-12-30 and checked
  after three finished specs. It does not hold back the merge; the result is added to "Outcome" later (user, 2026-12-29).
- **Instead of:** a goal per spec; a goal without a number.
- **Because:** recalculated from our logs, about 131,000 is what comes out if a conversation ends at 250,000 tokens at the latest, with 33 more
  restarts in a month. A rough figure: it assumes that a new conversation goes on with 50,000 tokens. A single long grill phase may lie above.
- **Consequence:** the average can also fall because there are more and smaller calls, so it counts only together with the cost per step (D5). If the
  goal is missed, we look for the reason and change a rule.

## D9 Quality is measured by the findings the review missed, with their cause

- **Decided:** the findings under "Missed" in `review.md` (046/D17) are the measure. For each one the assistant writes down whether saving could be
  the cause: a decision lost with a new conversation, a place that was not read, a weaker model. An important one with such a cause changes or
  takes back the rule at once. After three finished specs, more than two missed findings per spec on average count as lower quality (user,
  2026-12-29).
- **Instead of:** a new count; the number of findings of a review; a second review as a check.
- **Because:** the numbers exist already. Fewer findings can mean better code or a worse review. A second review would cost what was saved.
- **Consequence:** the starting value is thin, only 046 with two missed findings, so the cause counts more than the number. The assistant judges the
  cause itself; the user can object. Mistakes that nobody notices are not counted.

## D10 Each conversation gives its card back at the end, a hook makes sure of it

- **Decided:** a conversation gives its card back when it ends, and the next one takes it again. A hook at the end of a conversation, also on
  `/clear`, gives the card back if the assistant has not done it (user, 2026-12-29). Adds to D4.
- **Instead of:** a name of its own for each conversation; the rule alone; a hook after every answer (`Stop`).
- **Because:** the board refuses a card that is held, also under the same name, so a second conversation would count as "no spec". Conversations
  often end with `/clear`, where the assistant has no turn left to give the card back. `Stop` runs after every answer, so the card would be lost
  in the middle of the work.
- **Consequence:** the hook gives back only the card that this conversation took. After a crash it may not run; then the user releases the card. A
  conversation that is continued takes the card again. Of two conversations on one spec at the same time, only the one with the card
  counts for it.
