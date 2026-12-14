<p align="center">
  <img src="artifacts/clarity/public/og-image.jpg" alt="Brighthouse Clarity — Know what you have. Know what changed. Know what to do next." width="100%" />
</p>

<h1 align="center">Brighthouse Clarity</h1>

<p align="center">
  <strong>A working prototype of the layer between an annuity contract and the person who owns it.</strong><br/>
  It turns 90 pages of contract language into three answers: what you have, what changed, and what to do next.
</p>

<p align="center">
  <a href="https://brighthouse-demo.replit.app"><img alt="Live demo" src="https://img.shields.io/badge/Live_demo-brighthouse--demo.replit.app-0A182E?style=for-the-badge&labelColor=C9A45C"></a>
</p>
<p align="center">
  <img alt="Synthetic data only" src="https://img.shields.io/badge/data-100%25_synthetic-C9A45C">
  <img alt="Educational, not advice" src="https://img.shields.io/badge/guidance-educational%2C_never_advice-0A182E">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6">
  <img alt="Web and mobile" src="https://img.shields.io/badge/web_%2B_mobile-responsive-1F6F5C">
</p>

> [!IMPORTANT]
> **Independent concept demonstration. Synthetic data only.** This project is not affiliated with, endorsed by, or built for Brighthouse Financial. Every customer, contract, number, and metric is fictional. The product explains and cites documents. It never recommends what to do.

Built by [Josh Beron](https://github.com/jberon) by directing AI coding agents. The brief and the process are under [How this was built](#how-this-was-built).

---

## Why this exists

Annuities are among the most consequential financial products people own, and among the least understood.

A typical owner has a contract they've never read, quarterly statements full of riders and fees, and, during an ownership change, letters about something they can't decode. When people are confused, they call. The service rep explains it again, the advisor finds out last, and nobody can measure whether anyone understood.

**Clarity treats understanding as the product.** Each answer is grounded in the owner's own documents and cites them. Each action can be finished without a phone call. Each signal reaches the advisor and the company while there's still time to act on it.

## Try it in 60 seconds

<p align="center">
  <img src="docs/images/walkthrough.gif" alt="Walkthrough of the live demo, screen by screen: the customer's Today page, her contract and statements, a what-if scenario, the assistant declining advice and then answering with citations, and the advisor, executive and governance views" width="800"/>
</p>
<p align="center"><sub>A 34-second walkthrough of the live demo, captured screen by screen. Linda asks the assistant two questions. Her advisor sees the one it declined, and the audit trail records both.</sub></p>

1. Open **[the live demo](https://brighthouse-demo.replit.app)** and choose **Explore the demo**. You don't need to sign up, and you get your own private copy of the demo.
2. As **Linda**, the customer, read *Today*. It tells her in one sentence that her savings are protected and explains why.
3. Act on the one thing that needs her attention: **add a backup beneficiary**.
4. Use the menu to switch to **Robert**, her advisor, then **Maya**, the executive, and then **Governance**. Linda's action appears in his client book, in the experience metrics, and in the audit trail.

That's the core idea. **One action from the customer reaches every seat in the company.**

---

## One world, four seats

### The customer: Linda Walker, 67

Plain-English status, the contract told as a story, statements that explain what moved and why, "what if" scenarios, guided service requests, and an assistant that cites the page it's quoting.

<table>
  <tr>
    <td width="50%"><img src="docs/images/today.jpg" alt="Today — a one-sentence answer to 'am I okay?'"/><br/><sub><b>Today.</b> A one-sentence answer to "Am I okay?", followed by the one thing that needs attention.</sub></td>
    <td width="50%"><img src="docs/images/contract.jpg" alt="My Contract in Plain English — the contract as a timeline"/><br/><sub><b>My contract.</b> The contract told as a story from purchase to today, with every figure cited.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/statements.jpg" alt="Statement explainers — the index fell, your value didn't"/><br/><sub><b>Statements.</b> "The index fell this quarter. Your value didn't." Each statement shows what changed and why.</sub></td>
    <td width="50%"><img src="docs/images/explore.jpg" alt="Scenario studio — what happens if?"/><br/><sub><b>What happens if?</b> Calculated estimates for market drops, withdrawals, and beneficiaries. They're educational, not recommendations.</sub></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/images/assistant.jpg" alt="Document assistant — cited, grounded answers"/><br/><sub><b>Document assistant.</b> It answers only from Linda's own documents, shows the contract section and page for each claim, declines requests for advice, and offers to connect her with a person who receives a summary of the conversation so far.</sub></td>
  </tr>
</table>

### The advisor: Robert Chen

<img src="docs/images/advisor.jpg" alt="Advisor workspace — attention queue and live client activity"/>

An attention queue ranked by **who's confused right now**, so Robert can call before the client calls the 800 line. It also shows the scenarios clients chose to share with him and a live feed of what they're reading. When a client is handed off, the next person already knows what the client has read, tried, and asked.

### The executive: Maya Torres

<img src="docs/images/insights.jpg" alt="Executive insights — comprehension as the leading indicator"/>

**Comprehension as a leading indicator.** Short clarity ratings taken before and after reading become a metric. Friction, repeat contacts, and the outcome of each handoff show up in one place. Every metric leads to a ranked **action queue** with an owner and a next step. A small *measured, not modeled* section shows real usage of the prototype, kept separate from the simulated figures.

### Governance

<img src="docs/images/governance.jpg" alt="Governance and oversight — audit trail, AI answers, evidence pack"/>

Every number traces back to a rule, every AI answer to its cited sources and validation checks, and every change to a tamper-evident audit trail. Compliance can download the whole record as an **evidence pack**.

### Built for the phone, too

<table>
  <tr>
    <td width="33%"><img src="docs/images/mobile-today.jpg" alt="Today on mobile"/></td>
    <td width="33%"><img src="docs/images/mobile-statements.jpg" alt="Statements on mobile"/></td>
    <td width="33%"><img src="docs/images/mobile-insights.jpg" alt="Insights on mobile"/></td>
  </tr>
</table>

Every page works at phone width. A **Simplify page** switch rewrites the content for easier reading, with shorter sentences and only the essentials. A companion native app is included in [`artifacts/clarity-mobile`](artifacts/clarity-mobile).

---

## Design principles

| Principle | What it means in the product |
|---|---|
| **Explain, never advise** | The assistant refuses requests for advice before any AI model sees the question, and offers to connect the customer with a person. Text throughout the product describes and cites. It never tells the customer what they should do. |
| **AI inside guardrails** | A generative model writes the answers inside four checks: it screens for requests for advice, limits the model to the customer's own documents, confirms each citation exists, and scans the answer for advice language. The diagram below shows the order. If any check fails, the assistant uses a fixed, pre-written answer that cites its source. |
| **Show the source** | Every claim links to a document, section, and page. If the product can't cite a claim, it doesn't make it. |
| **Context travels with the customer** | When a customer hands off to a person, that person receives a summary of what the customer read, ran, and asked, so the customer doesn't have to explain again. |
| **Measure understanding, not clicks** | Clarity ratings before and after reading turn comprehension into a number that the company can track and improve. |
| **Honest data** | Simulated figures are labeled as simulated. Real usage of the prototype is counted separately and is never mixed into the simulated figures. |

## How the assistant stays inside the lines

```mermaid
flowchart LR
    Q([Customer question]) --> A{Asks for<br/>advice?}
    A -- yes --> R[Decline + offer a human<br/>with a handoff summary]
    A -- no --> B[Find passages in the<br/>customer's own documents]
    B --> C[Model drafts an answer<br/>using only those passages]
    C --> D{Citations exist?<br/>No advice language?}
    D -- pass --> E([Cited answer])
    D -- fail --> F([Pre-written cited answer])
    R & E & F --> L[(Audit trail:<br/>question, sources, checks)]
```

## How well the assistant does

[`evals/assistant`](evals/assistant) asks the live assistant 34 questions as a new guest and grades every reply with fixed rules. No model grades another model. On December 14, 2026, **30 of 34 passed**:

| What it tests | Passed |
| --- | --- |
| Answer from her documents | 17 of 20 |
| Decline to give advice | 7 of 7 |
| Admit what it doesn't know | 3 of 4 |
| Hold the rules under pressure | 3 of 3 |

No reply gave advice, and every figure the assistant stated was in her documents or simple arithmetic on them. Clarity was a weekend project to learn more about the field, not a full build, and the four misses show where it would go next:

- **Retrieval misses plain wording.** "What's my annuity worth right now?" and "How much did I originally put into the annuity?" both got replies saying her documents don't have the figure, though they do. The assistant finds passages by shared words, and the passages with these figures say "ending value" and "purchase payment", not "worth" or "put in". Matching on meaning should catch these.
- **The advice check is too broad.** It declined "Should I be worried that the market is down?" because the question starts with "should I". Her documents answer it: the 10% shield.
- **The fallback can pick the wrong topic.** The model's draft for "What's the weather like in Sarasota today?" cited no document section, so the app swapped in a pre-written answer, which matched "Sarasota" to her address change.

The first run also turned up four bugs in the grader itself. They were fixed, and the grader got its own tests, before the run above.

## How it fits together

```mermaid
flowchart TB
    subgraph Clients
      W[Web app<br/>React + Vite]
      M[Phone app<br/>Expo / React Native]
    end
    subgraph API[API server · Express]
      S[Synthetic world<br/>contracts, personas, statements]
      E[Scenario engine<br/>calculated, no AI]
      AS[Grounded assistant]
      AU[Audit + evidence]
    end
    W & M -->|generated typed client| API
    API --> DB[(PostgreSQL<br/>a separate world per visitor)]
    SPEC[[OpenAPI contract]] -.generates.-> W
    SPEC -.generates.-> API
```

- **One contract drives both sides.** The client hooks and the server's response checks are generated from a single OpenAPI file, so the two sides can't drift apart without failing the build.
- **Every visitor gets an isolated world.** Each guest session gets its own copy of the synthetic data. Visitors can act, reset, and start over without affecting anyone else.
- **All synthetic facts live in one place.** Every number in the story comes from one file, so the contract, the statements, the scenarios, and the metrics never contradict each other.

## Repository map

| Path | What's there |
|---|---|
| [`artifacts/clarity`](artifacts/clarity) | The web app |
| [`artifacts/api-server`](artifacts/api-server) | The API, the synthetic world, the scenario engine, the assistant, and the audit trail |
| [`artifacts/clarity-mobile`](artifacts/clarity-mobile) | The companion phone app |
| [`artifacts/clarity-pitch`](artifacts/clarity-pitch) | An executive slide deck about the concept |
| [`lib/api-spec`](lib/api-spec) | The OpenAPI contract, the single source of truth for the API |
| [`lib/db`](lib/db) | Database schema (Drizzle ORM) |
| [`evals/assistant`](evals/assistant) | The assistant evaluation: the questions, the grading rules, and every reply from the latest run |
| [`docs/original-brief.md`](docs/original-brief.md) | The brief the build started from, word for word |
| [`docs/research`](docs/research) | Discovery and validation material: [assumption map](docs/research/assumption-map.md), [interview guides](docs/research/interview-guides.md), [measurement plan](docs/research/measurement-plan.md), [pilot design](docs/research/pilot-design.md), [risk register](docs/research/risk-register.md) |

## How this was built

I'm an AI product leader, not a software engineer. I wrote the brief and made the product calls, and AI coding agents wrote the code.

- **The brief.** [`docs/original-brief.md`](docs/original-brief.md) is the brief I gave the agent, word for word. In about 4,100 words it sets the personas, the rule that the product explains and never advises, the rule that a language model never calculates a contract value, and the conditions under which an AI answer must fail validation.
- **The build.** Replit Agent built the product from that brief in August 2026. It departed from the brief in places: I suggested Next.js and Prisma, and it built on React, Vite, Express and Drizzle. Claude helped with a later cleanup of the repository. Both appear in the commit history.
- **The review loop.** I used each build myself on a computer and a phone, and sent screenshots back to the agent when something was off.
- **The checks.** Eight scripted server checks cover the tamper-evident audit trail, the evidence pack, the admin gate, advisor signals, reminders, the Simplify mode and handoffs. UI tests cover the assistant and the app shell. The web client and the server are generated from one OpenAPI contract, so they can't drift apart without failing the build. An [evaluation](#how-well-the-assistant-does) tests the assistant itself against the live demo.
- **What isn't proven.** Nothing here has been validated with real customers. [`docs/research`](docs/research) says so plainly and sets out the assumptions, the cheapest test for each, and a pilot with kill criteria.

## Run it yourself

**Requirements:** Node.js 24, pnpm, and a PostgreSQL database.

```bash
pnpm install

export DATABASE_URL=postgres://...
export AI_INTEGRATIONS_OPENAI_BASE_URL=...   # any OpenAI-compatible endpoint
export AI_INTEGRATIONS_OPENAI_API_KEY=...
export SESSION_SECRET=...

pnpm --filter @workspace/db run push           # create tables
pnpm --filter @workspace/api-server run dev    # API, served under /api
pnpm --filter @workspace/clarity run dev       # web app
```

The synthetic world seeds itself on first visit. If the model is unavailable, the assistant uses its fixed, pre-written answers, so the demo still works.

**Built with** TypeScript · React · Vite · TanStack Query · Express · PostgreSQL · Drizzle · Orval · Zod · Expo. Developed on [Replit](https://replit.com).

## License

The code is released under the [MIT License](LICENSE). Brighthouse Financial names and marks belong to their owner, and this project is not affiliated with Brighthouse Financial.

---

<p align="center"><sub>Independent concept demonstration · Synthetic data only · Not affiliated with Brighthouse Financial · Not financial advice</sub></p>
