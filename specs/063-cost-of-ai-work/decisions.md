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
- **Shorter answers, shorter files?** (idea of the user) Answers bring little. Files bring something where they are read often and as a whole:
  `CONTRIBUTING.md`, `ROADMAP.md` and the requirements. Better than cutting text is to split by step, so that only the needed part is read.
- **If we do nothing?** The work goes on, but large specs like 035 cost more after the build than the build itself.
- **Risk:** a shorter memory can make the assistant forget a decision. So what was decided has to be in the files before a conversation ends,
  and the findings that a review missed are counted along with the cost.
- **Conflicts with something we decided?** None. Takes up the follow-up "Smaller reviews" and builds on `review.md` (046/D17).
