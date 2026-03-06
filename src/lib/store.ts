import { createId } from "@/lib/utils";
import type { DocumentPayload, SuggestionGroup } from "@/lib/types";

const suggestionMap = new Map<string, SuggestionGroup>();
const waitlistLeads = new Map<string, { email: string; intentPlan?: string; createdAt: string }>();
const activeSubscriptions = new Map<string, { planId: string; status: string; updatedAt: string }>();
const documentMap = new Map<string, DocumentPayload>();

export function saveSuggestion(suggestion: SuggestionGroup): void {
  suggestionMap.set(suggestion.id, suggestion);
}

export function updateSuggestionStatus(
  suggestionId: string,
  status: SuggestionGroup["status"]
): SuggestionGroup | null {
  const current = suggestionMap.get(suggestionId);
  if (!current) {
    return null;
  }

  const updated = { ...current, status };
  suggestionMap.set(suggestionId, updated);
  return updated;
}

export function createSuggestion(input: Omit<SuggestionGroup, "id" | "createdAt" | "status">): SuggestionGroup {
  const suggestion: SuggestionGroup = {
    id: createId("sugg"),
    createdAt: new Date().toISOString(),
    status: "pending",
    ...input
  };

  saveSuggestion(suggestion);
  return suggestion;
}

export function addWaitlistLead(email: string, intentPlan?: string): { created: boolean; id: string } {
  const normalized = email.trim().toLowerCase();
  if (waitlistLeads.has(normalized)) {
    return { created: false, id: normalized };
  }

  waitlistLeads.set(normalized, {
    email: normalized,
    intentPlan,
    createdAt: new Date().toISOString()
  });

  return { created: true, id: createId("lead") };
}

export function setSubscription(email: string, planId: string, status: string): void {
  activeSubscriptions.set(email.toLowerCase(), {
    planId,
    status,
    updatedAt: new Date().toISOString()
  });
}

export function getSubscription(email: string): { planId: string; status: string; updatedAt: string } | null {
  return activeSubscriptions.get(email.toLowerCase()) ?? null;
}

export function createDocument(input?: {
  id?: string;
  title?: string;
  contentJson?: Record<string, unknown>;
  plainText?: string;
}): DocumentPayload {
  const id = input?.id ?? createId("doc");
  const existing = documentMap.get(id);
  if (existing) {
    return existing;
  }

  const document: DocumentPayload = {
    id,
    title: input?.title ?? "Untitled Draft",
    contentJson: input?.contentJson ?? {
      type: "doc",
      content: [{ type: "paragraph" }]
    },
    plainText: input?.plainText ?? "",
    updatedAt: new Date().toISOString()
  };

  documentMap.set(id, document);
  return document;
}

export function getDocument(id: string): DocumentPayload | null {
  return documentMap.get(id) ?? null;
}

export function updateDocument(
  id: string,
  input: Pick<DocumentPayload, "contentJson" | "plainText"> & { title?: string }
): DocumentPayload | null {
  const current = documentMap.get(id);
  if (!current) {
    return null;
  }

  const updated: DocumentPayload = {
    ...current,
    title: input.title ?? current.title,
    contentJson: input.contentJson,
    plainText: input.plainText,
    updatedAt: new Date().toISOString()
  };

  documentMap.set(id, updated);
  return updated;
}
