export type CurrencyCode = string;

export type RatePoint = {
  date: string;
  rate: number;
};

export type CurrencyStats = {
  base: CurrencyCode;
  quote: CurrencyCode;
  symbol: string;
  inverted: boolean;
  firstRate: number;
  latestRate: number;
  percentChange: number;
  minRate: number;
  maxRate: number;
  volatility: number;
  latestDate: string;
  direction: "appreciated" | "depreciated" | "flat";
};

export type CurrencySeries = {
  base: CurrencyCode;
  quote: CurrencyCode;
  points: RatePoint[];
  stats: CurrencyStats;
};

export type RatesResponse = {
  quote: CurrencyCode;
  start: string;
  end: string;
  currencies: CurrencySeries[];
  warnings: string[];
};

export type InterpretationRequest = {
  quote: CurrencyCode;
  start: string;
  end: string;
  currencies: CurrencySeries[];
};

export type InterpretationResponse = {
  headline: string;
  trendSummary: string;
  businessImplication: string;
  supplierNegotiationNotes: string[];
  caveats: string[];
};

export async function fetchRates(params: {
  bases: string[];
  quote: string;
  start: string;
  end: string;
}): Promise<RatesResponse> {
  const search = new URLSearchParams({
    base: params.bases.join(","),
    quote: params.quote,
    start: params.start,
    end: params.end
  });

  const response = await fetch(`/api/rates?${search.toString()}`);
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error ?? "Unable to fetch exchange-rate history.");
  }

  return payload as RatesResponse;
}

export async function fetchInterpretation(payload: InterpretationRequest): Promise<InterpretationResponse> {
  const response = await fetch("/api/interpret", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error ?? "Unable to generate an interpretation.");
  }

  return data as InterpretationResponse;
}
