import type { RatesResponse } from "@/lib/api";

function escapeCsv(value: string | number): string {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function ExportButton({ data }: { data: RatesResponse | null }) {
  function downloadCsv() {
    if (!data) return;

    const rows = [["date", "base", "quote", "rate"]];
    for (const currency of data.currencies) {
      for (const point of currency.points) {
        rows.push([point.date, currency.base, data.quote, String(point.rate)]);
      }
    }

    const csv = rows.map((row) => row.map(escapeCsv).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `novafx-${data.quote}-${data.start}-${data.end}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <button className="secondary-button" disabled={!data} onClick={downloadCsv} type="button">
      Export CSV
    </button>
  );
}
