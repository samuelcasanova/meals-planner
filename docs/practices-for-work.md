# Practices to take to work

What to move to the work AI context repo once this project ends. Add a line when a practice proves itself or fails;
move nothing until then.

**Decided:** the practices go, OpenSpec stays here. At work the same flow runs on skills and Markdown alone, which also
fits the context repo's rule of needing only `git` and a POSIX shell.

## The flow to build

| Step | What happens | Ends with |
|---|---|---|
| 1. Request | The developer gives the ticket or the idea as it is | — |
| 2. Drill | The agent reads the ticket, the code and the service's `docs/`, then asks one question at a time, only about gaps and contradictions | No open question that would change the solution |
| 3. Change document | The agent writes one document with the proposed solution | The developer approves it, before any code |
| 4. Build | Small steps, failing test first, each test named after its scenario | All scenarios have a passing test |
| 5. Close | Lasting parts move to `docs/`: new terms, rules, ADRs | The change document is no longer needed |

**The change document** has, in one file: why, the proposed solution, rejected alternatives, scenarios (only behaviour
specific to the domain), open questions, out of scope, and the steps. If it runs past about a screen, split the change.

**Two skills, so each can be used alone:** one for the drill, starting from `interview-me`, and one that writes the
change document, starting from the rules in [config.yaml](../openspec/config.yaml).

## Documentation in each service

`AGENTS.md` is loaded in every session, so it stays short and only says what is in `docs/` and when to read it. The
agent opens the rest when the task needs it (progressive disclosure).

| File | Holds | When the agent reads it |
|---|---|---|
| `docs/domain/glossary.md` | What each term means | Before naming anything |
| `docs/domain/context-map.md` | Boundaries and how services integrate | When a change crosses one |
| `docs/specs/<context>/` | The rules, as scenarios | When changing that behaviour |
| `docs/adr/` | Decisions and their reasons | Before reopening a design choice |

Terms and boundaries shared by several services belong in the context repo, not copied into each service.

## Skills

| Here | At work |
|---|---|
| `api-and-interface-design` | Feeds the existing backend skill |
| `frontend-ui-engineering` | Feeds the existing frontend skill |
| `context-engineering` | Feeds a new *architect* skill |
| `interview-me` | Becomes the drill skill |
| `code-review-and-quality`, `git-workflow-and-versioning` | Not copied: the work review and commit skills already do this. Take single ideas only |

- **Copy what changes the agent's behaviour, not the whole skill.** The work skills hold only what a model would get
  wrong without them; these are general guides of 300 lines or more.
- **The architect skill needs its own job.** Context engineering covers what the agent gets to read. Boundaries, the
  context map and ADRs would give it the rest, and planning across repos already has a skill.
- **Record where third-party skills come from** (as `skills-lock.json` does here).
- **Load the work skills only in work repos.** They are linked for the whole machine, and the sync creates the links
  again if they are removed by hand. It already links each repo's own skills; the global ones could work the same way.

## Practices

*Proven* = used here through several changes, or confirmed by the owner. *Trying* = adopted, not yet judged.

| Practice | Why | Status |
|---|---|---|
| Interview before the solution, only about gaps | Brings out rules and contradictions before code exists | Proven |
| One small change at a time | Each plan fits on about a screen and gets a real review | Proven |
| Spec only behaviour specific to the domain | Generic scenarios made the specs long and hid the real rules | Proven |
| Glossary terms in specs, code and tests | The agent and the team name things the same way | Proven |
| Output says only what is new to the reader | Plans that repeat the input are longer and harder to review | Proven |
| Corrections go into a shared rule, not only into the document reviewed | Otherwise the same correction comes back | Proven |
| A test that enforces layer and context boundaries ([architecture.ts](../src/architecture.ts)) | Immediate failure instead of a review comment | Proven |
| ADR for each decision that outlives its change | Later sessions don't reopen it | Proven |
| All lasting documentation in `docs/`, only work in progress elsewhere | It survives a change of tool | Trying |
| A test has the exact name of its scenario, and a check finds scenarios without one | Specs and tests drift apart unnoticed | Trying |
| The glossary says what a word means, the spec says what the rule is | The same rule in both had already become contradictory | Trying |
| In review, break each new rule on purpose and check that a test fails | A test passed whatever the code did, and reading it had not shown it | Trying |

The scenario check would be written in each repo's own test stack; it only compares names in Markdown and test files.

## Adapting them to existing services

- Document only what a change touches, never the whole service up front.
- "Generic behaviour is assumed" is risky there: where an old service departs from the standard, write that down.
- Take a rule from what the code does today, and confirm it with someone who knows the service before changing it.

## To decide

- Where the change document lives at work: in the branch, so it is reviewed with the code, or in the Jira ticket.
- What makes a request too small for the flow, so a one-line fix doesn't start an interview.
- Whether the practices hold when several people change the same specs. This project has only one.
