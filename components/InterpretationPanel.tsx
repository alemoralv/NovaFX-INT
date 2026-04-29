import type { InterpretationResponse } from "@/lib/api";

export function InterpretationPanel({
  interpretation,
  loading,
  disabled,
  error,
  onInterpret
}: {
  interpretation: InterpretationResponse | null;
  loading: boolean;
  disabled: boolean;
  error: string | null;
  onInterpret: () => void;
}) {
  return (
    <section className="panel interpretation-panel">
      <div className="interpretation-header">
        <div>
          <p className="eyebrow">OpenAI interpretation</p>
          <h2>Business reading for Novalan</h2>
          <p>Generates a concise view of appreciation/depreciation and what it can mean in supplier conversations.</p>
        </div>
        <button className="primary-button" disabled={disabled || loading} onClick={onInterpret} type="button">
          {loading ? "Interpreting..." : "Interpret graph"}
        </button>
      </div>

      {error ? <p className="error-message">{error}</p> : null}

      {interpretation ? (
        <div className="interpretation-content">
          <h3>{interpretation.headline}</h3>
          <p>{interpretation.trendSummary}</p>
          <p>{interpretation.businessImplication}</p>
          <div>
            <h4>Supplier discussion notes</h4>
            <ul>
              {interpretation.supplierNegotiationNotes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
          <div>
            <h4>Caveats</h4>
            <ul>
              {interpretation.caveats.map((caveat) => (
                <li key={caveat}>{caveat}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <p className="muted">Run a rates query first, then ask for an interpretation.</p>
      )}
    </section>
  );
}
