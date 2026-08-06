/**
 * Shared shapes for the Brighthouse Clarity synthetic world.
 * These mirror the OpenAPI contract (lib/api-spec/openapi.yaml); every route
 * response is additionally runtime-validated with @workspace/api-zod schemas.
 */

export interface SourceRef {
  documentId: string;
  documentTitle: string;
  sectionId: string | null;
  sectionTitle: string;
  page: string | null;
}

export interface ExplainedValue {
  id: string;
  label: string;
  value: string;
  simpleTerms: string;
  preciseRule: string | null;
  source: SourceRef | null;
  isEstimate: boolean;
  changeNote: string | null;
}

export interface ActionLink {
  label: string;
  target: string;
  description: string | null;
}

export interface CallReadyCard {
  department: string;
  phone: string;
  hours: string;
  verificationItems: string[];
  summary: string;
  questionsToAsk: string[];
  requestNumber: string | null;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  citations: SourceRef[];
  facts: string[];
  estimates: string[];
  nextAction: ActionLink | null;
  confidence: string | null;
  refused: boolean;
}

export interface ScenarioOutcome {
  label: string;
  before: string | null;
  after: string;
  explanation: string;
  isEstimate: boolean;
  tone: "positive" | "neutral" | "caution";
}

export interface ScenarioResultPayload {
  scenarioTypeId: string;
  title: string;
  question: string;
  calculationTimestamp: string;
  assumptions: { label: string; value: string }[];
  outcomes: ScenarioOutcome[];
  narrative: string;
  considerations: string[];
  advisorReviewRecommended: boolean;
  confidence: {
    level: "high" | "medium" | "low" | "insufficient";
    note: string;
  };
  rulesUsed: SourceRef[];
  disclaimer: string;
}

export interface RequestStage {
  stage: string;
  state: "complete" | "current" | "upcoming";
  date: string | null;
  detail: string | null;
}

export interface RequestRequirement {
  id: string;
  label: string;
  state: "met" | "missing" | "waived";
  explanation: string;
}

export interface RequestEvent {
  id: string;
  timestamp: string;
  title: string;
  detail: string;
}

export interface HandoffPayload {
  kind: "advisor_question" | "service_case";
  status: string;
  customerName: string;
  contractLabel: string;
  question: string;
  summary: string;
  relevantFacts: { label: string; value: string }[];
  documentsReviewed: string[];
  scenariosExplored: string[];
  actionsAttempted: string[];
  sentiment: string;
  urgency: string;
  citations: SourceRef[];
  destinationTeam: string;
  consentGiven: boolean;
  promise: string;
}
