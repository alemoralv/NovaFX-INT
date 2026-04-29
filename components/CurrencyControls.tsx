import { DEFAULT_CURRENCIES, isCurrencyCode, normalizeCurrencyCode } from "@/lib/currencies";

export type CurrencyControlsProps = {
  selected: string[];
  quote: string;
  start: string;
  end: string;
  customCurrency: string;
  loading: boolean;
  onSelectedChange: (selected: string[]) => void;
  onQuoteChange: (quote: string) => void;
  onStartChange: (start: string) => void;
  onEndChange: (end: string) => void;
  onCustomCurrencyChange: (value: string) => void;
  onAddCustomCurrency: () => void;
  onSubmit: () => void;
};

export function CurrencyControls({
  selected,
  quote,
  start,
  end,
  customCurrency,
  loading,
  onSelectedChange,
  onQuoteChange,
  onStartChange,
  onEndChange,
  onCustomCurrencyChange,
  onAddCustomCurrency,
  onSubmit
}: CurrencyControlsProps) {
  function toggleCurrency(code: string) {
    if (selected.includes(code)) {
      onSelectedChange(selected.filter((item) => item !== code));
      return;
    }
    onSelectedChange([...selected, code]);
  }

  const normalizedCustom = normalizeCurrencyCode(customCurrency);
  const canAddCustom = isCurrencyCode(normalizedCustom) && !selected.includes(normalizedCustom);

  return (
    <section className="panel space-y-5">
      <div>
        <p className="eyebrow">Currency basket</p>
        <div className="currency-grid mt-3">
          {DEFAULT_CURRENCIES.map((currency) => (
            <button
              className={selected.includes(currency.code) ? "currency-chip selected" : "currency-chip"}
              key={currency.code}
              onClick={() => toggleCurrency(currency.code)}
              type="button"
            >
              <span>{currency.code}</span>
              <small>{currency.region}</small>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto]">
        <label className="field">
          <span>Compare against</span>
          <input
            maxLength={3}
            onChange={(event) => onQuoteChange(normalizeCurrencyCode(event.target.value))}
            placeholder="MXN"
            value={quote}
          />
        </label>
        <label className="field">
          <span>Add another currency</span>
          <input
            maxLength={3}
            onChange={(event) => onCustomCurrencyChange(normalizeCurrencyCode(event.target.value))}
            placeholder="KRW, CAD, BRL..."
            value={customCurrency}
          />
        </label>
        <button className="secondary-button self-end" disabled={!canAddCustom} onClick={onAddCustomCurrency} type="button">
          Add
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto]">
        <label className="field">
          <span>Start date</span>
          <input onChange={(event) => onStartChange(event.target.value)} type="date" value={start} />
        </label>
        <label className="field">
          <span>End date</span>
          <input onChange={(event) => onEndChange(event.target.value)} type="date" value={end} />
        </label>
        <button className="primary-button self-end" disabled={loading || selected.length === 0} onClick={onSubmit} type="button">
          {loading ? "Loading..." : "Go"}
        </button>
      </div>
    </section>
  );
}
