# 046 Manual test

What is tried by hand before this is merged: what to do and what should be seen, in order. The user and the AI
assistant go through it together. Nothing is ticked or written here; the result goes into "Outcome" of
[requirements.md](requirements.md).

## Before you start

1. In `mpc-mate`, on the branch `spec/046-backlog-board`: `npm install`.
2. `npm run backlog -- browser` and open `/board` in the browser.

## Test 1: The board at a glance (E1)

1. Look at the board.

You should see:

- ten columns, from "Intent" to "Done";
- 047 in "Intent", 046 in "Manual test", all others in "Requirements".

## Test 2: Move a card (E4)

1. Drag 062 to "Design" and reload the page. Open the card and click a file under "References".
2. Drag it back to the top of "Requirements".

You should see:

- the card stays where you put it, also after the reload;
- in "Design" it links to `intent.md`, `decisions.md` and `requirements.md`, back in "Requirements" no longer to `requirements.md`; a click shows the file.

## Test 3: Two agents (E2, E3)

1. The assistant starts two agents that both take a card.

You should see:

- two different cards with the names of the agents.

The assistant checks:

- neither has taken over the card of the other; afterwards both cards are given back.

## Test 4: A moved card is noticed (E4)

1. An agent holds a card. Move this card to another column.
2. Tell the agent to go on.

You should see:

- the agent says that the card has been moved and asks.

## Test 5: What others see (E5, E7)

1. Drag one card to another column.
2. The assistant runs `npm run roadmap`. Look at `ROADMAP.md`.
3. Drag the card back, the assistant runs the command again.

You should see:

- the spec is listed under its new column, and nobody has typed that;
- after going back the file is as before.

## Test 6: A board of one's own (E6)

1. The assistant runs `npm run board -- <empty folder>` in a fresh copy of the project and opens the board.

You should see:

- the same cards in the same columns as on your board.
