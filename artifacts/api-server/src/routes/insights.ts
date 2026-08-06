import { Router, type IRouter } from "express";
import { desc } from "drizzle-orm";
import {
  GetAdvisorChannelResponse,
  GetInsightsFrictionResponse,
  GetInsightsFunnelResponse,
  GetInsightsOverviewResponse,
  GetInsightsVoiceResponse,
  ListJourneysResponse,
  ListOpportunitiesResponse,
} from "@workspace/api-zod";
import { db, interactionEventsTable } from "@workspace/db";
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

router.get("/insights/overview", async (_req, res) => {
  const events = await db
    .select()
    .from(interactionEventsTable)
    .orderBy(desc(interactionEventsTable.createdAt))
    .limit(8);

  const live = events.map((e) => {
      const mapped = liveSignalLabel(
        e.eventType,
        (e.route as string | null) ?? null,
      );
      return {
        id: `sig-${e.id}`,
        time: formatTime(e.createdAt),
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

router.get("/insights/funnel", (_req, res) => {
  res.json(GetInsightsFunnelResponse.parse(FUNNEL));
});

router.get("/insights/friction", (_req, res) => {
  res.json(GetInsightsFrictionResponse.parse(FRICTION));
});

router.get("/insights/voice", (_req, res) => {
  res.json(GetInsightsVoiceResponse.parse(VOICE));
});

router.get("/insights/opportunities", (_req, res) => {
  res.json(ListOpportunitiesResponse.parse(OPPORTUNITIES));
});

router.get("/insights/journeys", (_req, res) => {
  res.json(ListJourneysResponse.parse(JOURNEYS));
});

router.get("/insights/advisor-channel", (_req, res) => {
  res.json(GetAdvisorChannelResponse.parse(ADVISOR_CHANNEL));
});

export default router;
