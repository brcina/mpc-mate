# The workflow in pictures

From an idea to merged code, for people who want the overview first. The rules behind it are in
[CONTRIBUTING.md](../CONTRIBUTING.md#workflow); if the two differ, the rules count.

Colours in all diagrams: **orange** is the user, **blue** is the AI assistant, **green** is a result,
**grey** is set aside.

## 1. Bird's-eye view

First the text, then the code. The spec is written on `main`, only the build gets a branch and a pull request.

```mermaid
flowchart TB
  subgraph spec["SPEC PHASE · on main, no pull request"]
    direction LR
    idea["Intent:<br/>challenge the idea,<br/>write intent.md"] --> okidea{{"User approves<br/>intent.md,<br/>parks or drops"}}
    okidea --> req["Requirements<br/>what and why"]
    req --> design["Design and<br/>manual test"]
    design --> ready(["Ready:<br/>Definition of Ready met"])
  end
  subgraph build["BUILD PHASE · on a branch, one pull request"]
    direction LR
    go["Agent takes the<br/>top card in Ready"] --> code["Code, tests,<br/>AI review"]
    code --> test{{"User tests<br/>by hand"}}
    test --> review{{"User reviews<br/>the code, if needed"}}
    review --> merge{{"User<br/>merges"}}
    merge --> done(["Done"])
  end
  spec --> build

  classDef user fill:#f59e0b,stroke:#92400e,color:#000
  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef result fill:#22c55e,stroke:#14532d,color:#000
  class okidea,test,review,merge user
  class idea,req,design,go,code ai
  class ready,done result
```

A spec in "Ready" is free to build. The user says once that work goes on, and agents take the cards from the top; no "build it" for each spec.

### Three levels

Each file is one level of abstraction below the one before. The user approves the top one.

```mermaid
flowchart TB
  i["intent.md<br/>What do we want,<br/>what do we expect?<br/>no technical terms"] --> r["requirements.md<br/>What exactly does it do,<br/>in every case?"]
  r --> d["design.md<br/>How is it built?"]
  r -- "every expectation<br/>is tried" --> m["manual-test.md"]
  r -. "an expectation<br/>cannot be met" .-> i

  classDef user fill:#f59e0b,stroke:#92400e,color:#000
  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  class i user
  class r,d,m ai
```

## 2. Spec phase: reading and editing a text

The same round for `requirements.md` and then for `design.md` with `manual-test.md`, as often as the user wants to read them. Neither needs an approval: the spec is ready when the [Definition of Ready](../CONTRIBUTING.md#definition-of-ready) is met, and may then be built without asking again. The user has to read only "Chosen way" in `design.md`, and only if there are new parts, a new dependency, a new data format, another way of talking to the MPC or an ADR. `intent.md` is different: the user reads and approves it before anything else is written from it, after the [idea is challenged](#2a-intent-from-the-idea-to-the-approved-page).

```mermaid
flowchart TB
  write["Write the file,<br/>commit on main,<br/>open it in the editor"] --> read["Read and edit.<br/>Questions as a line with > ?"]
  read --> ok{"More to change?"}
  ok -- "yes" --> work["Read the changes,<br/>answer every > ? line,<br/>commit"]
  work --> read
  ok -- "no" --> next(["Next column<br/>on the board"])

  classDef user fill:#f59e0b,stroke:#92400e,color:#000
  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef result fill:#22c55e,stroke:#14532d,color:#000
  class read,ok user
  class write,work ai
  class next result
```

Before the user reads the requirements, both go through the open questions together (grill phase), and a second AI
looks for contradictions and gaps.

## 2a. Intent: from the idea to the approved page

Every idea is challenged first, with five questions ([CONTRIBUTING.md](../CONTRIBUTING.md#challenging-an-idea)). A bug whose
aim is obvious skips that: three short parts are enough. In both cases the user approves the page, as everything else is written
from it. What is small and not urgent is parked.

```mermaid
flowchart TB
  find["Finding or idea"] --> kind{"What is it?"}
  kind -- "small, not urgent" --> park["Line in FOLLOW-UPS.md,<br/>title in the roadmap"]
  kind -- "bug, aim obvious" --> bug["intent.md short:<br/>now, expected, must stay"]
  kind -- "feature, improvement,<br/>research" --> ch["Challenge:<br/>why, gain,<br/>another clean way that costs less,<br/>doing nothing, worth"]
  ch --> intent["Write intent.md,<br/>commit, open it"]
  intent --> ok{"User reads intent.md:<br/>approve, change,<br/>park or drop?"}
  ok -- "change" --> intent
  ok -- "ticks the box" --> req(["Requirements<br/>grill phase"])
  ok -- "park" --> parked(["parked<br/>reason in intent.md"])
  ok -- "drop" --> dropped(["dropped<br/>reason stays"])
  bug --> intent

  classDef user fill:#f59e0b,stroke:#92400e,color:#000
  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef result fill:#22c55e,stroke:#14532d,color:#000
  classDef side fill:#9ca3af,stroke:#374151,color:#000
  class kind,ok user
  class find,ch,intent,bug ai
  class req result
  class park,parked,dropped side
```

## 3. Research: the optional side trip

Only if a question cannot be settled by thinking. It can start from the requirements or from the design, and it always
comes back with an answer.

```mermaid
flowchart TB
  q["Open question in the spec"] --> doc["1. Manuals and web"]
  doc --> a1{"Answered?"}
  a1 -- "no" --> lap["2. Trial on the laptop"]
  lap --> a2{"Answered?"}
  a2 -- "no" --> dev["3. Trial on the MPC,<br/>agreed with the user"]
  a1 -- "yes" --> ans(["Answer with date<br/>goes into the spec on main"])
  a2 -- "yes" --> ans
  dev --> ans
  lap -.-> trial["Trial code<br/>on research/NNN:<br/>keep useful scripts,<br/>delete the branch"]
  dev -.-> trial

  classDef user fill:#f59e0b,stroke:#92400e,color:#000
  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef result fill:#22c55e,stroke:#14532d,color:#000
  classDef side fill:#9ca3af,stroke:#374151,color:#000
  class dev user
  class q,doc,lap,a1,a2 ai
  class ans result
  class trial side
```

"It does not work" is an answer too. Research ends with the answer, without a pull request; the list of what belongs to
that is in [CONTRIBUTING.md](../CONTRIBUTING.md#research). If several specs wait for it, the research gets a spec of its own, which ends here.

## 4. Build phase: from "Ready" to the merge

The pull request is not a place for review: that has happened before. It is the gate (check `test`) and the written
summary with a number to point to.

The assistant works alone until the manual test. It asks only if something would be written on the MPC, or if the spec
has to change in something the user would notice: spec changes are committed on `main`, never on the branch.

```mermaid
flowchart TB
  go["Take the top card in Ready"] --> check["Spec check by a small AI model:<br/>what is unclear?"]
  check --> code["Code and tests"]
  check -. "spec wrong or incomplete" .-> back["Spec changed on main,<br/>user approves what they would notice"]
  hand -. "spec wrong or incomplete" .-> back
  back -.-> code
  code --> air["Review by a second AI,<br/>fix the findings"]
  air --> e2e["npm run e2e on the MPC,<br/>if script or writing changed"]
  e2e --> hand["Test by hand<br/>along manual-test.md"]
  hand -- "something is wrong" --> fix["Fix on the branch"]
  fix --> hand
  hand -- "all fine" --> need["AI decides:<br/>code review needed?"]
  need -- "yes" --> difit["Code review in difit"]
  need -- "no, reason<br/>written down" --> log
  difit -- "comments" --> fix2["Work in the comments"]
  fix2 --> difit
  difit -- "all fine" --> log["Entry in the process log:<br/>what did each step bring?"]
  log --> tidy["Rebase and squash<br/>to a few commits"]
  tidy --> push["Push the branch"]
  push --> pr["Open the pull request<br/>(asks first only after<br/>a code review)"]
  pr --> ci["Gate: check test on GitHub<br/>(the review is already done)"]
  ci --> merge["Rebase and merge"]
  merge --> done(["Done, on main"])

  classDef user fill:#f59e0b,stroke:#92400e,color:#000
  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef result fill:#22c55e,stroke:#14532d,color:#000
  class go,hand,difit,merge user
  class check,code,air,e2e,fix,fix2,need,log,tidy,push,pr,ci,back ai
  class done result
```

The assistant asks whether the MPC is free before each run of the [end-to-end test](../CONTRIBUTING.md#end-to-end-test). It runs
again before the pull request if the code has changed since.

After every three specs the [process log](process-log.md) is read together: at most one change to the workflow, with its reason.

## 5. What this looks like in Git

Text goes straight onto `main`. The branch with trial code is deleted when the question is answered. Only the build comes back.

```mermaid
gitGraph
  commit id: "Idea"
  commit id: "Requirements"
  branch "research/NNN"
  commit id: "Trial code"
  checkout main
  commit id: "Answer in the spec"
  commit id: "Design: Ready"
  branch "spec/NNN"
  commit id: "Code + tests"
  commit id: "Review fixes"
  checkout main
  merge "spec/NNN" id: "Pull request"
```

## 6. The board

One card per open spec, in the column of the step that comes next. Orange columns wait for the user.

```mermaid
flowchart LR
  subgraph s["SPEC PHASE"]
    direction LR
    i["Intent"] --> r["Requirements"] --> d["Design"] --> y["Ready"]
  end
  subgraph b["BUILD PHASE"]
    direction LR
    c["Build"] --> a["AI review"] --> m["Manual test"] --> v["Code review"] --> p["Pull request"] --> x(["Done"])
    m -. "error" .-> c
  end
  s -- "an agent takes<br/>the top card" --> b

  classDef user fill:#f59e0b,stroke:#92400e,color:#000
  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef result fill:#22c55e,stroke:#14532d,color:#000
  class i,r,m,v,p user
  class d,y,c,a ai
  class x result
```

The board lies outside the repo, so there is one state for everybody and not one per branch.

What a step costs is counted from the card: who held it, and in which column it lay ([CONTRIBUTING.md](../CONTRIBUTING.md#cost-of-a-step)).

```mermaid
flowchart LR
    take["Conversation<br/>takes the card"] --> work["Works, starts agents"]
    work --> count["Counts the step"]
    count --> dear{"More than twice<br/>the usual?"}
    dear -- "yes" --> ask["User: was it worth it?"]
    dear -- "no" --> move["Moves the card"]
    ask --> move
    move --> back["Gives the card back,<br/>at the latest by the hook"]

    classDef user fill:#f59e0b,stroke:#92400e,color:#000
    classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
    class ask user
    class take,work,count,move,back ai
```

```mermaid
flowchart LR
  user(["You"]) -- "move cards<br/>in the browser" --> board[("Board<br/>one card per spec")]
  agents["Agents, each in<br/>its own worktree"] -- "npm run backlog:<br/>take and move a card" --> board
  board -- "npm run roadmap" --> road["ROADMAP.md<br/>public"]
  road -- "npm run board,<br/>once" --> other[("Board of<br/>somebody else")]

  classDef user fill:#f59e0b,stroke:#92400e,color:#000
  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef result fill:#22c55e,stroke:#14532d,color:#000
  class user user
  class agents ai
  class board,road,other result
```

## Where do I look?

| Question                            | File                                                                                            |
| ----------------------------------- | ----------------------------------------------------------------------------------------------- |
| Which step comes next for a spec?   | the board (`npm run backlog -- browser`), as an overview [ROADMAP.md](../ROADMAP.md)            |
| What is this about, in plain words? | `specs/NNN-title/intent.md`                                                                     |
| What do we build, and why?          | `specs/NNN-title/requirements.md`                                                               |
| How is it built?                    | `specs/NNN-title/design.md`                                                                     |
| What do I have to try out?          | `specs/NNN-title/manual-test.md`                                                                |
| What are the exact rules?           | [CONTRIBUTING.md](../CONTRIBUTING.md#workflow)                                                  |
| Why do we work like this?           | [ADR 0007](adr/0007-spec-driven-workflow.md), [ADR 0008](adr/0008-spec-on-main-pr-for-build.md) |
