# 063 Cost of AI work: intent

**Kind:** improvement

- [x] Approved by the user (2026-12-29)

## Motivation

Working with the AI uses up a lot, and we do not see where it goes. I thought the code reviews were the expensive part, but a first count
says that most of it goes into our long conversations, because the assistant reads everything said and shown so far again at every step. I want to
spend less, without the work getting worse.

## Result

The same work costs clearly less: at each step the assistant reads less than 130,000 tokens (word pieces) on average, instead of 198,000 today. I
still get the same quality: no more mistakes slip through than before. For each finished spec I can see what each step cost and what it brought. I
am told when a step costs more than twice its average, and I decide whether it was worth it.

## Not included

- A weaker model for the code review: it finds the real mistakes and is only a small part of the cost.
- A hard limit that stops the work in the middle.
- The exact bill: we compare the steps with each other, not with an invoice.

## Effort

Medium: the counting is a small script, but whether the quality stays the same only shows after several specs.
