# 063 Manual test

What is tried by hand before this is merged: what to do and what should be seen, in order. Nothing is ticked or written here; the result goes into
"Outcome" of [requirements.md](requirements.md).

The assistant goes through part A alone and writes down what it saw, also what it could not try. Then the user looks at part B, which only they can
judge: whether the numbers and messages tell them something. If part A has an error, it is settled before part B.

# Part A: the assistant alone

## Before you start

1. Choose a card nobody is working on, called "Trial" below, and note its column.
2. Tests 3 and 4 use a copy of the numbers, never the real ones.
3. Conversations for the tests run in terminal tabs of their own. Only these are closed.

## Test 1: The card is given back (D10)

1. Start a new conversation and let it take the card Trial. Look at the card, then send `/clear`.
2. Do the same again, but leave with `/exit`.
3. Do the same again, but close the tab.
4. Let one conversation take the card Trial. Start a second one and end it with `/exit`.

You should see:

- after 1 and 2: the name is gone from the card, and the card is in the same column;
- after 3: write down what happens; if the name stays, that is a known limit;
- after 4: the name is still there.

## Test 2: What did each step cost? (E1)

1. Let a conversation take the card Trial and ask it something. Move the card to the next column from outside this conversation.
2. Ask the conversation something again and let it start an agent.
3. `python3 tools/cost.py step` for this card.

You should see:

- two steps with an amount each;
- the agent counts in the second step.

## Test 3: An expensive step (E2, E3)

1. Add invented values to the copy: three other specs with a cheap step, then one with an expensive step. Count the expensive step.
2. Save an answer, then print the table for the process log.
3. Count a step with the usual cost.

You should see:

- for the expensive one a message with the step, its cost, the usual cost and the facts for a likely reason;
- the answer below the table;
- for the usual one no message.

## Test 4: Saved numbers last (D6)

1. In the copy: count, take the logs away, count again.

You should see:

- the same numbers as before.

## Test 5: Totals and the check after three specs (E4, E5, E6)

1. `python3 tools/cost.py period 2026-12-30`.
2. Open the template of `review.md`.

You should see:

- the share of "no spec"; specs and "no spec" add up to the total;
- one average per call that can be compared with 130,000;
- under "Missed" a place for whether saving could be the cause.

## Afterwards

1. Move the card Trial back to its column and give it back. Remove the lines of these tests from `holds.jsonl`, so that they do not count for that
   spec.

# Part B: the user looks

A few minutes. The assistant opens everything and says in short what came out of part A.

## Test 6: A card moved in the browser (E1)

1. The assistant holds the card Trial. Drag it to the next column in the browser, and back again at the end.
2. Ask: "What did Trial cost so far?"

You should see:

- an amount for the new column as well, although you moved the card yourself.

## Test 7: The process log (E1)

1. Look at the newest entry in `docs/process-log.md`.

You should see:

- what each step cost next to what it brought. Does it tell you something?
- no times and nothing from our conversations.

## Test 8: The message (E2, E3)

1. Read the message from test 3, with the reason in the words of the assistant.

You should see:

- a message you can answer: was it worth it?

## Test 9: What belongs to no spec (E4, E5)

1. Look at the share of "no spec" and the average per call from test 5.

You should see:

- a share that fits your impression. If it is large, the other numbers are worth little.
