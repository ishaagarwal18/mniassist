import { PricingCategory } from '@autoreach/api/messaging/pricing-category.enum';

/** A category from the API (number or name) as a person reads it. */
export function categoryLabel(category: unknown): string {
  if (typeof category === 'number') {
    return category === PricingCategory.UtilityInWindow
      ? 'Utility (in window)'
      : (PricingCategory[category] ?? String(category));
  }
  return String(category);
}
