export { cn } from "cn";

export function formatPrice(value: string) {
  const numericPrice = Number(value);
  return Number.isFinite(numericPrice) ? `$${numericPrice.toFixed(2)}` : value;
}
