/** Default markup added on top of the supplier price. */
export const DEFAULT_MARKUP_PERCENT = 20;

/** Public price = supplier price + markup, rounded to the nearest rupee. */
export function applyMarkup(supplierPrice: number, markupPercent: number): number {
  return Math.round(supplierPrice * (1 + markupPercent / 100));
}
