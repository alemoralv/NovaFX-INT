import type { RatesResponse } from "@/lib/api";

function formatPercent(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}

export function SummaryCards({ data }: { data: RatesResponse | null }) {
  if (!data) return null;

  return (
    <section className="summary-grid">
      {data.currencies.map((currency) => (
        <article className="summary-card" key={currency.base}>
          <div className="summary-card-header">
            <div>
              <p className="eyebrow">{currency.base}/{currency.quote}</p>
              <h3>{currency.stats.latestRate.toLocaleString(undefined, { maximumFractionDigits: 6 })}</h3>
            </div>
            <span className={`direction ${currency.stats.direction}`}>{currency.stats.direction}</span>
          </div>
          <dl>
            <div>
              <dt>Change</dt>
              <dd>{formatPercent(currency.stats.percentChange)}</dd>
            </div>
            <div>
              <dt>Range</dt>
              <dd>{currency.stats.minRate.toFixed(4)} - {currency.stats.maxRate.toFixed(4)}</dd>
            </div>
            <div>
              <dt>Volatility</dt>
              <dd>{currency.stats.volatility.toFixed(2)}%</dd>
            </div>
            <div>
              <dt>Yahoo symbol</dt>
              <dd>{currency.stats.symbol}{currency.stats.inverted ? " inverted" : ""}</dd>
            </div>
          </dl>
        </article>
      ))}
    </section>
  );
}
