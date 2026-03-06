export type ChatRole = "user" | "assistant" | "system";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
}

export interface SuggestionOp {
  id: string;
  kind: "replace" | "insert" | "delete";
  from: number;
  to: number;
  oldText: string;
  newText: string;
}

export interface SuggestionGroup {
  id: string;
  documentId: string;
  status: "pending" | "applied" | "rejected";
  summary: string;
  operations: SuggestionOp[];
  createdAt: string;
}

export interface DocumentPayload {
  id: string;
  title: string;
  contentJson: Record<string, unknown>;
  plainText: string;
  updatedAt: string;
}

export interface PricingTier {
  id: "free" | "pro" | "studio";
  name: string;
  price: string;
  description: string;
  features: string[];
  cta: string;
  stripePriceEnv?: string;
}
