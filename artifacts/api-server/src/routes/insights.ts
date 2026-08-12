import { Router, type IRouter } from "express";
import { count, desc, eq, gte, like, notLike } from "drizzle-orm";
import {
  GetAdvisorChannelResponse,
  GetLivePilotResponse,
  GetInsightsFrictionResponse,
  GetInsightsFunnelResponse,
  GetInsightsOverviewResponse,
  GetInsightsVoiceResponse,
  ListJourneysResponse,
  ListOpportunitiesResponse,
} from "@workspace/api-zod";
import {
  aiAuditEntriesTable,
  comprehensionRecordsTable,
  db,
  interactionEventsTable,
  scenariosTable,
  serviceRequestsTable,
  usersTable,
} from "@workspace/db";
import { requireOwner } from "../lib/owner";
import {
  ADVISOR_CHANNEL,
  FRICTION,
  FUNNEL,
  JOURNEYS,
  liveSignalLabel,
  OPPORTUNITIES,
  OVERVIEW_STATIC,
  SIMULATED_LABEL,
  VOICE,
} from "../lib/clarity/insights";

const router: IRouter = Router();

/**
 * The pilot's fixed start instant — the synthetic world's "today". Everything
 * seeded into a demo world is deliberately dated before this, so live-pilot
 * counts taken from here forward contain only real user activity, and the
 * cutoff never drifts as the real calendar advances.
 */
const PILOT_START = new Date("2026-08-06T00:00:00.000Z");

const BASELINE_SIGNALS = [
  {
    id: "sig-base-1",
    time: "Aug 3, 4:44 PM",
    event: "Scenario shared with advisor",
    detail: "Consented context transfer",
    tone: "positive" as const,
  },
  {
    id: "sig-base-2",
    time: "Jul 28, 2:22 PM",
    event: "Service request submitted",
    detail: "Guided digital workflow — confirmation issued",
    tone: "positive" as const,
  },
  {
    id: "sig-base-3",
    time: "Jul 16, 3:12 PM",
    event: "Statement story viewed",
    detail: "Before/after comparison opened",
    tone: "neutral" as const,
  },
];

function formatTime(d: Date): string {
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Live events read as a feed: recent activity gets a relative label
 *  ("4 min ago"), anything older falls back to the dated form. */
function formatLiveTime(d: Date): string {
  const min = Math.floor((Date.now() - d.getTime()) / 60_000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min} min ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return hr === 1 ? "1 hr ago" : `${hr} hr ago`;
  return formatTime(d);
}

router.get("/insights/overview", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  // Live signals are strictly the caller's own activity — the only
  // cross-account surface is /insights/live-pilot, which exposes bare counts.
  const events = await db
    .select()
    .from(interactionEventsTable)
    .where(eq(interactionEventsTable.ownerId, ownerId))
    .orderBy(desc(interactionEventsTable.createdAt))
    .limit(8);

  const live = events.map((e) => {
      const mapped = liveSignalLabel(
        e.eventType,
        (e.route as string | null) ?? null,
      );
      return {
        id: `sig-${e.id}`,
        time: formatLiveTime(e.createdAt),
        event: mapped.event,
        detail: mapped.detail,
        tone: mapped.tone,
      };
    });

  const liveSignals = [...live, ...BASELINE_SIGNALS].slice(0, 8);

  res.json(
    GetInsightsOverviewResponse.parse({
      asOf: new Date().toISOString(),
      simulatedLabel: SIMULATED_LABEL,
      ...OVERVIEW_STATIC,
      liveSignals,
    }),
  );
});

router.get("/insights/funnel", (req, res) => {
  if (!requireOwner(req, res)) return;
  res.json(GetInsightsFunnelResponse.parse(FUNNEL));
});

router.get("/insights/friction", (req, res) => {
  if (!requireOwner(req, res)) return;
  res.json(GetInsightsFrictionResponse.parse(FRICTION));
});

router.get("/insights/voice", (req, res) => {
  if (!requireOwner(req, res)) return;
  res.json(GetInsightsVoiceResponse.parse(VOICE));
});

router.get("/insights/opportunities", (req, res) => {
  if (!requireOwner(req, res)) return;
  res.json(ListOpportunitiesResponse.parse(OPPORTUNITIES));
});

router.get("/insights/journeys", (req, res) => {
  if (!requireOwner(req, res)) return;
  res.json(ListJourneysResponse.parse(JOURNEYS));
});

router.get("/insights/advisor-channel", (req, res) => {
  if (!requireOwner(req, res)) return;
  res.json(GetAdvisorChannelResponse.parse(ADVISOR_CHANNEL));
});

router.get("/insights/live-pilot", async (req, res) => {
  if (!requireOwner(req, res)) return;
  const liveSince = PILOT_START;
  const [owners, guests, events, answers, requestRows, scenarioRows, transitionChecks] = await Promise.all([
    db.select({ n: count() }).from(usersTable).where(notLike(usersTable.id, "guest-%")),
    db.select({ n: count() }).from(usersTable).where(like(usersTable.id, "guest-%")),
    db.select({ n: count() }).from(interactionEventsTable),
    db
      .select({ n: count() })
      .from(aiAuditEntriesTable)
      .where(gte(aiAuditEntriesTable.timestamp, liveSince)),
    db
      .select({ n: count() })
      .from(serviceRequestsTable)
      .where(gte(serviceRequestsTable.createdAt, liveSince)),
    db
      .select({ n: count() })
      .from(scenariosTable)
      .where(gte(scenariosTable.createdAt, liveSince)),
    db
      .select({ n: count() })
      .from(comprehensionRecordsTable)
      .where(like(comprehensionRecordsTable.context, "%transition%")),
  ]);
  const fmt = (v: number | null | undefined) => String(v ?? 0);
  res.json(
    GetLivePilotResponse.parse({
      label: "Live pilot telemetry — real usage of this prototype",
      caveat:
        "Real counts from signed-in accounts and anonymous guest sessions in this deployment, each with its own isolated demo world. Seeded demo history is excluded — only activity since the pilot began is counted. Small numbers, honestly measured.",
      stats: [
        {
          id: "evaluators",
          label: "Pilot accounts",
          value: fmt(owners[0]?.n),
          detail: "Signed-in users, each provisioned with an isolated demo world",
        },
        {
          id: "guests",
          label: "Guest demo worlds",
          value: fmt(guests[0]?.n),
          detail: "Anonymous evaluators exploring without an account — same isolated world, counted separately",
        },
        {
          id: "events",
          label: "Interactions captured",
          value: fmt(events[0]?.n),
          detail: "Screens, guided flows, scenarios, and questions across all pilot accounts and guest worlds",
        },
        {
          id: "answers",
          label: "Assistant answers logged",
          value: fmt(answers[0]?.n),
          detail: "Every answer grounded, cited, and written to the AI audit trail — refusals included",
        },
        {
          id: "requests",
          label: "Service requests tracked",
          value: fmt(requestRows[0]?.n),
          detail: "Digital-first requests moving through plain-English status tracking",
        },
        {
          id: "scenarios",
          label: "Scenarios explored",
          value: fmt(scenarioRows[0]?.n),
          detail: "Educational what-if estimates run through the deterministic rules engine",
        },
        {
          id: "transition-comprehension",
          label: "Acquisition clarity check-ins",
          value: fmt(transitionChecks[0]?.n),
          detail:
            "Before/after self-ratings on the ownership-transition explainer — comprehension measured on the exact topic driving customer anxiety right now",
        },
      ],
    }),
  );
});

export default router;
