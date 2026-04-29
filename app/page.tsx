"use client";

import { useState } from "react";
import { CurrencyControls } from "@/components/CurrencyControls";
import { ExportButton } from "@/components/ExportButton";
import { FxChart } from "@/components/FxChart";
import { InterpretationPanel } from "@/components/InterpretationPanel";
import { SummaryCards } from "@/components/SummaryCards";
import { fetchInterpretation, fetchRates, type InterpretationResponse, type RatesResponse } from "@/lib/api";
import { DEFAULT_SELECTED, defaultDateRange, normalizeCurrencyCode } from "@/lib/currencies";

const initialRange = defaultDateRange();

export default function Home() {
  const [selected, setSelected] = useState<string[]>(DEFAULT_SELECTED);
  const [quote, setQuote] = useState(process.env.NEXT_PUBLIC_DEFAULT_QUOTE ?? "MXN");
  const [start, setStart] = useState(initialRange.start);
  const [end, setEnd] = useState(initialRange.end);
  const [customCurrency, setCustomCurrency] = useState("");
  const [chartMode, setChartMode] = useState<"rate" | "normalized">("rate");
  const [rates, setRates] = useState<RatesResponse | null>(null);
  const [interpretation, setInterpretation] = useState<InterpretationResponse | null>(null);
  const [loadingRates, setLoadingRates] = useState(false);
  const [loadingInterpretation, setLoadingInterpretation] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [interpretationError, setInterpretationError] = useState<string | null>(null);

  function addCustomCurrency() {
    const code = normalizeCurrencyCode(customCurrency);
    if (code && !selected.includes(code)) {
      setSelected([...selected, code]);
      setCustomCurrency("");
    }
  }

  async function loadRates() {
    setLoadingRates(true);
    setError(null);
    setInterpretation(null);
    setInterpretationError(null);

    try {
      const data = await fetchRates({ bases: selected, quote, start, end });
      setRates(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to fetch rates.");
      setRates(null);
    } finally {
      setLoadingRates(false);
    }
  }

  async function loadInterpretation() {
    if (!rates) return;
    setLoadingInterpretation(true);
    setInterpretationError(null);

    try {
      const data = await fetchInterpretation({
        quote: rates.quote,
        start: rates.start,
        end: rates.end,
        currencies: rates.currencies
      });
      setInterpretation(data);
    } catch (err) {
      setInterpretationError(err instanceof Error ? err.message : "Unable to interpret graph.");
    } finally {
      setLoadingInterpretation(false);
    }
  }

  return (
    <main className="page-shell">
      <section className="hero">
        <div>
          <p className="eyebrow">Novalan currency intelligence</p>
          <h1>Track supplier FX exposure before it hits margins.</h1>
          <p>
            Compare USD, EUR, AUD, CNY, GBP, CHF, JPY, INR, VND or any other currency against MXN, USD, or a custom quote currency using Yahoo Finance data.
          </p>
        </div>
        <div className="hero-card">
          <span>Default quote</span>
          <strong>{quote || "MXN"}</strong>
          <small>Designed for supplier discussions and purchase timing.</small>
        </div>
      </section>

      <CurrencyControls
        customCurrency={customCurrency}
        end={end}
        loading={loadingRates}
        onAddCustomCurrency={addCustomCurrency}
        onCustomCurrencyChange={setCustomCurrency}
        onEndChange={setEnd}
        onQuoteChange={setQuote}
        onSelectedChange={setSelected}
        onStartChange={setStart}
        onSubmit={loadRates}
        quote={quote}
        selected={selected}
        start={start}
      />

      {error ? <p className="error-message">{error}</p> : null}
      {rates?.warnings.length ? (
        <div className="warning-box">
          {rates.warnings.map((warning) => <p key={warning}>{warning}</p>)}
        </div>
      ) : null}

      <div className="toolbar">
        <ExportButton data={rates} />
      </div>

      <FxChart data={rates} mode={chartMode} onModeChange={setChartMode} />
      <SummaryCards data={rates} />
      <InterpretationPanel
        disabled={!rates}
        error={interpretationError}
        interpretation={interpretation}
        loading={loadingInterpretation}
        onInterpret={loadInterpretation}
      />
    </main>
  );
}
