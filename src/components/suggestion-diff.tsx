import type { SuggestionGroup } from "@/lib/types";

interface SuggestionDiffProps {
  suggestion: SuggestionGroup;
  onApply: () => void;
  onReject: () => void;
  loading: boolean;
}

export function SuggestionDiff({ suggestion, onApply, onReject, loading }: SuggestionDiffProps) {
  const operation = suggestion.operations[0];

  if (!operation) {
    return (
      <section className="panelSection">
        <h3>AI Suggestions</h3>
        <p>No operations were returned.</p>
      </section>
    );
  }

  return (
    <section className="panelSection" aria-live="polite">
      <h3>AI Suggestions</h3>
      <p>{suggestion.summary}</p>
      <div className="diffPreview">
        <p className="diffDelete">{operation.oldText || "(no removed text)"}</p>
        <p className="diffAdd">{operation.newText || "(no inserted text)"}</p>
      </div>
      <div className="actionRow">
        <button type="button" className="primaryButton" onClick={onApply} disabled={loading}>
          {loading ? "Applying..." : "Apply"}
        </button>
        <button type="button" className="secondaryButton" onClick={onReject} disabled={loading}>
          Reject
        </button>
      </div>
    </section>
  );
}
