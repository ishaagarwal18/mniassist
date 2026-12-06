import { TemplateCategory } from '../../../proxy/messaging/template-category.enum';

/**
 * The templates a person may pick for a campaign or a reply. A one-time-passcode (authentication) template carries its code in a
 * button as well as the body, and a campaign or a reply has nothing to put there, so Meta refuses the send. Those templates are
 * sent by what generates the code (verification, re-order and field-service codes, or the public API), which pick them in their
 * own settings, so they are simply left out of these lists.
 */
export function withoutAuthentication<T extends { category?: TemplateCategory }>(
  templates: readonly T[],
): T[] {
  return templates.filter((t) => t.category !== TemplateCategory.Authentication);
}
