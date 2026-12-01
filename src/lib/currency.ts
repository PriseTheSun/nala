/** Convert numeric decimal strings from the mask without floating-point rounding. */
export function decimalToCents(value: string): string {
  if (value === "" || value === "-") return value;
  const match = /^(-?)(\d*)(?:\.(\d{0,2}))?$/.exec(value);
  if (!match || (!match[2] && !match[3])) return "";
  const digits = `${match[2] || "0"}${(match[3] || "").padEnd(2, "0")}`
    .replace(/^0+(?=\d)/, "");
  return `${match[1]}${digits}`;
}

export function centsToDecimal(value: string | number): string {
  const cents = String(value);
  if (cents === "" || cents === "-") return cents;
  if (!/^-?\d+$/.test(cents)) return "";
  const sign = cents.startsWith("-") ? "-" : "";
  const digits = cents.replace(/^-/, "").padStart(3, "0");
  return `${sign}${digits.slice(0, -2)}.${digits.slice(-2)}`;
}
