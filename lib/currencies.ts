export type CurrencyOption = {
  code: string;
  name: string;
  region: string;
};

export const DEFAULT_CURRENCIES: CurrencyOption[] = [
  { code: "USD", name: "US Dollar", region: "United States" },
  { code: "EUR", name: "Euro", region: "European Union" },
  { code: "AUD", name: "Australian Dollar", region: "Australia" },
  { code: "CNY", name: "Chinese Yuan", region: "China" },
  { code: "GBP", name: "British Pound", region: "United Kingdom" },
  { code: "CHF", name: "Swiss Franc", region: "Switzerland" },
  { code: "JPY", name: "Japanese Yen", region: "Japan" },
  { code: "INR", name: "Indian Rupee", region: "India" },
  { code: "VND", name: "Vietnamese Dong", region: "Vietnam" }
];

export const DEFAULT_SELECTED = ["USD", "EUR", "CNY", "GBP"];

export function normalizeCurrencyCode(value: string): string {
  return value.trim().toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3);
}

export function isCurrencyCode(value: string): boolean {
  return /^[A-Z]{3}$/.test(value);
}

export function defaultDateRange(): { start: string; end: string } {
  const end = new Date();
  const start = new Date();
  start.setFullYear(end.getFullYear() - 1);
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10)
  };
}
