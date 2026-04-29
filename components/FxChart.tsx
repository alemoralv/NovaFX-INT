"use client";

import { useMemo } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import type { RatesResponse } from "@/lib/api";

type ChartMode = "rate" | "normalized";

type ChartRow = {
  date: string;
  [currency: string]: string | number;
};

const COLORS = ["#124E78", "#D89D4E", "#6A994E", "#9B5DE5", "#F15BB5", "#00A6A6", "#EF476F", "#118AB2", "#073B4C"];

function buildRows(data: RatesResponse, mode: ChartMode): ChartRow[] {
  const byDate = new Map<string, ChartRow>();

  for (const currency of data.currencies) {
    const firstRate = currency.points[0]?.rate ?? 1;
    for (const point of currency.points) {
      const row = byDate.get(point.date) ?? { date: point.date };
      row[currency.base] = mode === "normalized" ? (point.rate / firstRate) * 100 : point.rate;
      byDate.set(point.date, row);
    }
  }

  return Array.from(byDate.values()).sort((a, b) => String(a.date).localeCompare(String(b.date)));
}

export function FxChart({ data, mode, onModeChange }: { data: RatesResponse | null; mode: ChartMode; onModeChange: (mode: ChartMode) => void }) {
  const rows = useMemo(() => (data ? buildRows(data, mode) : []), [data, mode]);

  if (!data) {
    return (
      <section className="panel empty-chart">
        <p className="eyebrow">Exchange-rate chart</p>
        <h2>Select currencies and click Go</h2>
        <p>NovaFX will pull Yahoo Finance history and plot each currency against your comparison currency.</p>
      </section>
    );
  }

  return (
    <section className="panel">
      <div className="chart-header">
        <div>
          <p className="eyebrow">Exchange-rate chart</p>
          <h2>{mode === "normalized" ? "Normalized index" : `Rates against ${data.quote}`}</h2>
          <p>{data.start} to {data.end}</p>
        </div>
        <div className="segmented-control" role="tablist">
          <button className={mode === "rate" ? "active" : ""} onClick={() => onModeChange("rate")} type="button">
            Rate
          </button>
          <button className={mode === "normalized" ? "active" : ""} onClick={() => onModeChange("normalized")} type="button">
            Index
          </button>
        </div>
      </div>

      <div className="chart-box">
        <ResponsiveContainer height="100%" width="100%">
          <LineChart data={rows} margin={{ top: 20, right: 24, left: 4, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" minTickGap={36} />
            <YAxis domain={["auto", "auto"]} tickFormatter={(value) => Number(value).toFixed(mode === "normalized" ? 0 : 2)} />
            <Tooltip formatter={(value) => Number(value).toFixed(mode === "normalized" ? 2 : 4)} />
            <Legend />
            {data.currencies.map((currency, index) => (
              <Line
                connectNulls
                dataKey={currency.base}
                dot={false}
                key={currency.base}
                stroke={COLORS[index % COLORS.length]}
                strokeWidth={2}
                type="monotone"
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
