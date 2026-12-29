# 063 Manual test

What is tried by hand before this is merged: what to do and what should be seen, in order. The user and the AI
assistant go through it together. Nothing is ticked or written here; the result goes into "Outcome" of
[requirements.md](requirements.md).

## Before you start

1. Choose a card nobody is working on, called "Trial" below. The assistant notes its column and opens the board in the browser.
2. Test 4 uses a copy of the numbers, never the real ones.

## Test 1: The card is given back (D10)

1. Start a new conversation and say: "Take the card Trial." Look at the board, then type `/clear`.
2. Do the same again, but leave with `/exit`.
3. Do the same again, but close the terminal window.
4. Let one conversation take the card Trial. Start a second one and end it with `/exit`.

You should see:

- after 1 and 2: the name is gone from the card, and the card is in the same column;
- after 3: write down what happens; if the name stays, that is a known limit;
- after 4: the name is still there.

## Test 2: What did each step cost? (E1)

1. Let a conversation take the card Trial, ask it something, and drag the card to the next column in the browser. Ask something again.
2. Ask: "What did Trial cost so far?"

You should see:

- two steps with an amount each, although you moved the card yourself.

The assistant checks:

- an agent started in the second step counts there.

## Test 3: The process log (E1)

1. Open `docs/process-log.md` and look at the newest entry.

You should see:

- one row per column of the board, with the cost next to what the step brought;
- no times and nothing from our conversations.

## Test 4: An expensive step (E2, E3)

1. The assistant adds invented values to a copy of the numbers: three other specs with a cheap step, then one with an expensive step.
2. It counts the expensive step. Answer its question.
3. It counts a step with the usual cost.

You should see:

- for the expensive one a message with the step, its cost, the usual cost and a likely reason that makes sense to you;
- your answer, in short, below the table for the process log;
- for the usual one no message.

## Test 5: What belongs to no spec (E4)

1. Ask: "How much of the work since 2026-12-30 belongs to no spec?"

You should see:

- a share in percent. Does it fit your impression? If it is large, the other numbers are worth little.

The assistant checks:

- specs and "no spec" add up to the total.

## Test 6: Does it work? (E5, E6)

The real answer comes after three finished specs. Now we only try whether the question can be answered.

1. Ask: "How much does a call read on average since 2026-12-30?"
2. Open a `review.md` and look at "Missed".

You should see:

- one number that can be compared with 130,000;
- for each missed finding whether saving could be the cause.

## Afterwards

1. Drag the card Trial back to its column. The assistant removes the lines of these tests from `holds.jsonl`, so that the trial does not count
   for that spec.
