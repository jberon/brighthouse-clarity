# Brighthouse Clarity

**Know what you have. Know what changed. Know what to do next.**

Brighthouse Clarity is a working prototype of a layer that helps annuity owners understand their contracts and act on them. It also gives their advisors and the company the context to help.

**[Open the live demo →](https://brighthouse-demo.replit.app)**  
No sign-up needed. Choose **Explore the demo** to get your own private copy of the demo, which you can reset at any time.

> **Independent concept demonstration. Synthetic data only.**  
> This project is not affiliated with, endorsed by, or built for Brighthouse Financial. Every customer, contract, number, and metric in it is fictional. Nothing in the product is financial advice. It explains and cites the documents, and it never recommends what to do.

---

## The problem

Annuities are among the most consequential and least understood products people own. A customer receives a 90-page contract, quarterly statements full of riders and fees, and, during an acquisition, letters about a company change they can't decode. When confused, they call. The call center explains the same things again, advisors find out last, and nobody can measure whether anyone understood.

## What the demo shows

The demo is one fictional world seen from four seats. Use the menu to switch between them. When one person acts, the other seats see it.

| Seat | Who | What they get |
|---|---|---|
| **Customer** | Linda Walker, 68, annuity owner | A plain-English **Today** view, her contract told as a story, statement explainers that show what changed and why, a scenario studio ("what would my family receive?"), guided service requests with tracking, and an assistant that answers only from her own documents and cites the page. |
| **Advisor** | Robert Chen, Linda's financial professional | A ranked list of clients who are confused or stuck, so he can call before they call the 800 line, plus scenarios his clients shared with him and summaries for handing a conversation to another person. |
| **Executive** | Maya Torres, customer-experience leadership | Comprehension measured as a leading indicator, friction and repeat-contact signals, a ranked queue of improvements with an owner for each, and a live feed of activity in the demo. |
| **Governance** | Compliance and risk | Every assistant answer is logged with its citations and validation checks. The audit trail is tamper-evident, and the evidence pack can be downloaded. |

**Try this:** as Linda, start the beneficiary update. Then switch to Robert and Maya. The completed request appears in the advisor's book, the executive metrics, and the audit trail.

## Design principles

- **Explain, don't advise.** The assistant refuses requests for advice and offers to connect the customer with a person. Every answer cites the source document and section.
- **AI inside guardrails.** A generative model writes the answers. It only sees the customer's own documents, its citations are checked, and its output is scanned for advice language. If any check fails, the assistant falls back to a fixed, pre-written answer. Every answer and every refusal is logged.
- **The context travels with the customer.** When Linda hands off to a person, they receive a summary of what she has already read, run, and asked, so she doesn't have to explain it again.
- **Measure understanding, not just activity.** Short clarity ratings taken before and after reading turn comprehension into a metric that executives can act on.

## What's in this repository

| Folder | What it is |
|---|---|
| `artifacts/clarity` | The web app (React + Vite) |
| `artifacts/api-server` | The API and the synthetic world: personas, contract facts, scenario engine, assistant, audit trail (Express + PostgreSQL) |
| `artifacts/clarity-mobile` | A companion phone app (Expo / React Native) |
| `artifacts/clarity-pitch` | An executive slide deck about the concept |
| `lib/api-spec` | The OpenAPI contract that the client and server code are generated from |
| `lib/db` | Database schema (Drizzle ORM) |
| `docs/research` | Discovery and validation notes: assumptions, interview guides, risks, measurement, pilot plan |

## Running it locally

Requirements: Node.js 24, pnpm, and a PostgreSQL database.

```bash
pnpm install
export DATABASE_URL=postgres://...
export AI_INTEGRATIONS_OPENAI_BASE_URL=...    # any OpenAI-compatible endpoint
export AI_INTEGRATIONS_OPENAI_API_KEY=...
export SESSION_SECRET=...
pnpm --filter @workspace/db run push          # create tables
pnpm --filter @workspace/api-server run dev   # API on $PORT, mounted at /api
pnpm --filter @workspace/clarity run dev      # web app
```

The synthetic world seeds itself the first time someone signs in. If a model call fails or doesn't pass the checks, the assistant uses the fixed, pre-written answers instead.

Built on [Replit](https://replit.com).
