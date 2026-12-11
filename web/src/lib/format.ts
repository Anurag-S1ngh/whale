export const pct = (x: number, digits = 0) => `${(x * 100).toFixed(digits)}%`;

export const int = (x: number) => Math.round(x).toLocaleString("en-US");

export const kg = (x: number) => (x >= 1000 ? `${(x / 1000).toFixed(1)} t` : `${Math.round(x).toLocaleString("en-US")} kg`);

export const eur = (x: number, digits = 0) =>
  `€${x.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;

export const hourLabel = (h: number) => `${String(h).padStart(2, "0")}:00`;

/** "PAIN AU CHOCOLAT" -> "Pain au chocolat" */
export const productName = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();
