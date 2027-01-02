# The workflow in pictures

From an idea to merged code, for people who want the overview first. The rules behind it are in
[docs/process/](process/); if the two differ, the rules count.

Colours in all diagrams: **orange** is the user, **blue** is the AI assistant, **green** is a result,
**grey** is set aside.

## 1. Bird's-eye view

The user takes part at the start and at the end, and releases each step in between. The spec is written on `develop`, the build gets a branch, the release to `main` a pull request.

```mermaid

flowchart TB
  intent{{"Intent: grill,<br/>user approves intent.md"}} --> res["Research:<br/>can it be done?"]
  res --> req["Requirements"]
  req --> design["Design"]
  design --> checks["End-to-end checks,<br/>they fail first"]
  checks --> rw["Requirements and design<br/>tidied up"]
  rw --> sr["Spec review"]
  sr --> code["Build until<br/>they pass"]
  code --> e2e["End-to-end test<br/>on the MPC"]
  e2e --> air["AI review"]
  air --> dev["Merge into develop"]
  dev --> merge{{"Release: user<br/>merges into main"}}
  merge --> done(["Done"])
  res -. "not possible<br/>as wanted" .-> intent

  classDef user fill:#f59e0b,stroke:#92400e,color:#000
  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef result fill:#22c55e,stroke:#14532d,color:#000
  class intent,merge user
  class res,req,design,checks,sr,code,air,e2e,dev ai
  class done result
```

The assistant asks in between only if an expectation cannot be met or only in another way, or if songs, the MPC or rights
are at risk or something is hard to take back ([spec.md](process/spec.md#when-the-user-is-asked)).

### Three levels

Each file is one level of abstraction below the one before. The user approves the top one.

```mermaid

flowchart TB
  i["intent.md<br/>What do we want,<br/>what do we expect?<br/>no technical terms"] --> r["requirements.md<br/>What exactly does it do,<br/>in every case?"]
  r --> d["design.md<br/>How is it built?"]
  r -- "every expectation<br/>is checked" --> m["end-to-end test"]
  r -. "an expectation<br/>cannot be met" .-> i

  classDef user fill:#f59e0b,stroke:#92400e,color:#000
  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef result fill:#22c55e,stroke:#14532d,color:#000
  class i user
  class r,d,m ai
```

## 2. Spec phase: reading a text, only on wish

Requirements and design are not handed over. The user can ask for any of them; then this round runs
([spec.md](process/spec.md#editing-a-spec)).

```mermaid

flowchart TB
  write["Commit the file,<br/>open it in the editor"] --> read["Read and edit.<br/>Questions as a line with > ?"]
  read --> ok{"More to change?"}
  ok -- "yes" --> work["Read the changes,<br/>answer every > ? line,<br/>commit"]
  work --> read
  ok -- "no" --> next(["Work goes on"])

  classDef user fill:#f59e0b,stroke:#92400e,color:#000
  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef result fill:#22c55e,stroke:#14532d,color:#000
  class read,ok user
  class write,work ai
  class next result
```

## 2a. Intent: from the idea to the approved page

Every idea is challenged first, with six questions ([spec.md](process/spec.md#challenging-an-idea)). A bug whose
aim is obvious skips that: four short parts are enough. The intent conversation searches neither code nor specs; except for a bug, a
[check](process/spec.md#check-before-the-approval) in a context of its own looks at feasibility, effort and conflicts. Then comes a short
grill about everything the user would notice, and the user approves the page, as everything else is written from it. What is small and
not urgent is parked. A [small change](process/spec.md#small-changes) goes from the approved page straight to the end-to-end checks,
then build and AI review.

```mermaid
flowchart TB
  find["Finding or idea"] --> kind{"What is it?"}
  kind -- "small, not urgent" --> park["Line in BACKLOG.md,<br/>title in the roadmap"]
  kind -- "bug, aim obvious" --> bug["intent.md short:<br/>now, expected,<br/>how it works, must stay"]
  kind -- "mini feature,<br/>small bug" --> sm["intent.md small:<br/>use or now,<br/>expected, must stay"]
  sm --> chk
  kind -- "feature, improvement,<br/>research" --> ch["Challenge:<br/>why, gain,<br/>another clean way that costs less,<br/>doing nothing, worth,<br/>one spec or several"]
  ch --> intent["Write intent.md,<br/>commit, open it"]
  intent --> chk["Check, own context:<br/>possible? how big?<br/>what contradicts?"]
  chk -- "problem" --> intent
  chk -- "fits" --> grill["Short grill:<br/>open cases"]
  grill --> ok{"User reads intent.md:<br/>approve, change,<br/>park or drop?"}
  ok -- "change" --> intent
  ok -- "ticks the box" --> req(["Research,<br/>requirements"])
  ok -- "ticks, small" --> e2ec(["End-to-end checks"])
  ok -- "park" --> parked(["parked<br/>reason in intent.md"])
  ok -- "drop" --> dropped(["dropped<br/>reason stays"])
  bug --> ok

  classDef user fill:#f59e0b,stroke:#92400e,color:#000
  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef result fill:#22c55e,stroke:#14532d,color:#000
  classDef side fill:#9ca3af,stroke:#374151,color:#000
  class kind,ok user
  class find,ch,intent,bug,sm,chk,grill ai
  class req,e2ec result
  class park,parked,dropped side
```

## 3. Research: can it be done?

The step after the approved intent, done by the assistant alone. What is already known takes one line.

```mermaid

flowchart TB
  q["Each expectation"] --> doc["1. SDK, manuals, web"]
  doc --> a1{"Answered?"}
  a1 -- "no" --> lap["2. Trial on the laptop"]
  lap --> a2{"Answered?"}
  a2 -- "no" --> dev["3. Trial on the MPC,<br/>in the test project"]
  a1 -- "yes" --> can{"Can it be met<br/>as wanted?"}
  a2 -- "yes" --> can
  dev --> can
  can -- "yes" --> ans(["Answer with source<br/>in the spec"])
  can -- "no, or only<br/>in another way" --> user{{"Back to the user:<br/>change, park or drop"}}

  classDef user fill:#f59e0b,stroke:#92400e,color:#000
  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef result fill:#22c55e,stroke:#14532d,color:#000
  class user user
  class q,doc,lap,dev,a1,a2,can ai
  class ans result
```

"It does not work" is an answer too. Research ends without a pull request; the list of what belongs to that is in
[spec.md](process/spec.md#research). If several specs wait for it, the research gets a spec of its own, which ends here.

## 4. Build phase: from "E2E checks" to the merge

Review happens on the branch, then it is merged into `develop`. The pull request to `main` is the release: the gate
(check `test`, whole end-to-end test) and the written summary.

```mermaid

flowchart TB
  go["Take the top card<br/>in E2E checks"] --> e2ec["A separate agent writes<br/>the end-to-end checks,<br/>they fail on the MPC"]
  e2ec --> rw["Fresh agent tidies up<br/>requirements and design:<br/>only removes or shortens"]
  rw --> sr["Spec review by a second AI:<br/>intent, requirements,<br/>design, checks"]
  sr -- "important findings:<br/>fix spec or checks" --> sr
  sr --> code["Code and tests,<br/>stage by stage"]
  code --> e2e["npm run e2e on the MPC,<br/>the checks that failed before"]
  e2e -- "something is wrong" --> fix["Fix on the branch"]
  fix --> e2e
  e2e -- "all passed" --> air["Review by a second AI,<br/>per stage if large,<br/>none if tiny and harmless"]
  air --> need["AI decides:<br/>code review needed?"]
  need -- "yes" --> difit{{"Code review in difit"}}
  need -- "no, reason<br/>written down" --> log
  difit -- "comments" --> fix2["Work in the comments"]
  fix2 --> difit
  difit -- "all fine" --> log["Entry in the process log:<br/>what did each step bring?"]
  log --> tidy["Rebase and squash,<br/>merge into develop, push"]
  tidy --> full["Release, when the user asks:<br/>all tests and npm run e2e"]
  full --> pr["Pull request<br/>develop to main"]
  pr --> ci["Gate: check test on GitHub"]
  ci --> merge{{"User: merge commit"}}
  merge --> done(["Done, on main"])

  classDef user fill:#f59e0b,stroke:#92400e,color:#000
  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef result fill:#22c55e,stroke:#14532d,color:#000
  class difit,merge user
  class go,e2ec,sr,code,air,e2e,fix,fix2,need,log,tidy,full,pr,ci ai
  class done result
```

The [end-to-end test](process/build.md#end-to-end-test) runs without asking: before the code (the new checks fail), in the stages with the groups of the changed parts, in the
column "E2E" after the build with the checks that failed before, and as a whole before a release.

After every three specs the [process log](process-log.md) is read together: at most one change to the workflow, with its reason.

## 5. What this looks like in Git

Text goes straight onto `develop`. The branch with trial code is deleted when the question is answered. The build comes back
into `develop`; `main` only moves with a release.

```mermaid
gitGraph
  commit id: "Released"
  branch develop
  commit id: "Intent"
  commit id: "Design: Ready"
  branch "spec/NNN"
  commit id: "Failing checks"
  commit id: "Code + tests"
  commit id: "Review fixes"
  checkout develop
  merge "spec/NNN" id: "After review"
  checkout main
  merge develop id: "Pull request"
```

## 6. The board

One card per open spec, in the column of the step that comes next. Orange columns wait for the user.

```mermaid
flowchart LR
  subgraph s["SPEC PHASE"]
    direction LR
    i["Intent"] --> r["Requirements"] --> d["Design"]
  end
  subgraph b["BUILD PHASE"]
    direction LR
    y["E2E checks"] --> sr["Spec review"] --> c["Build"] --> e["E2E"] --> a["AI review"] --> v["Code review"] --> p["Pull request"] --> x(["Done"])
    a -. "error" .-> c
  end
  s -- "an agent takes<br/>the top card" --> b

  classDef user fill:#f59e0b,stroke:#92400e,color:#000
  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef result fill:#22c55e,stroke:#14532d,color:#000
  class i,v,p user
  class r,d,y,sr,c,e,a ai
  class x result
```

The board lies outside the repo, so there is one state for everybody and not one per branch.

What a step costs is counted from the card: who held it, and in which column it lay ([board.md](process/board.md#cost-of-a-step)).

```mermaid
flowchart LR
    take["Conversation<br/>takes the card"] --> work["Works, starts agents"]
    work --> count["Counts the step"]
    count --> dear{"More than twice<br/>the usual?"}
    dear -- "yes" --> tell["Tells, without a question:<br/>new tokens and cache reads,<br/>5h and week limit"]
    dear -- "no" --> move["Report 'ok'<br/>moves the card"]
    tell --> move
    move --> back["Gives the card back,<br/>at the latest by the hook"]

    classDef user fill:#f59e0b,stroke:#92400e,color:#000
    classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
    class take,work,count,tell,move,back ai
```

```mermaid
flowchart LR
  user(["You"]) -- "move cards<br/>in the browser" --> board[("Board<br/>one card per spec")]
  agents["Agents, each in<br/>its own worktree"] -- "report ok:<br/>moves the card" --> board
  hand["dispatch.sh"] -- "checks the column,<br/>puts the name on" --> board
  hand -- "task" --> agents
  dog["Watchdog<br/>without AI"] -. "reads, reports<br/>what is left lying" .-> board
  board -- "npm run roadmap" --> road["ROADMAP.md<br/>public"]
  road -- "npm run board,<br/>once" --> other[("Board of<br/>somebody else")]

  classDef user fill:#f59e0b,stroke:#92400e,color:#000
  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef result fill:#22c55e,stroke:#14532d,color:#000
  class user user
  class agents,hand,dog ai
  class board,road,other result
```

## Where do I look?

| Question                            | File                                                                                                |
| ----------------------------------- | --------------------------------------------------------------------------------------------------- |
| Which step comes next for a spec?   | the board (`npm run backlog -- browser`), as an overview [ROADMAP.md](../ROADMAP.md)                |
| What is this about, in plain words? | `specs/NNN-title/intent.md`                                                                         |
| What do we build, and why?          | `specs/NNN-title/requirements.md`                                                                   |
| How is it built?                    | `specs/NNN-title/design.md`                                                                         |
| What are the exact rules?           | [docs/process/](process/)                                                                           |
| Why do we work like this?           | [ADR 0007](adr/0007-spec-driven-workflow.md), [ADR 0015](adr/0015-develop-branch-pr-for-release.md) |
