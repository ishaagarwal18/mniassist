/** Public API of the platform module. Other modules import from '@autoreach/platform' only. */
export { ArAuthShell } from './account/auth-shell';
export {
  LANDING_PLANS,
  limitLines,
  planByKey,
  planKey,
  priceLabel,
} from '@autoreach/core/plans/landing-plans';
export type { Cycle } from '@autoreach/core/plans/landing-plans';
export { ArWhatsNew, RELEASES } from './help/whats-new';
export { ArBusinessProfile } from './settings/business-profile';
export {
  SHIPMENT_STATE,
  deliveryLabel,
  isPincode,
  isTrackingUrl,
  parseKg,
} from './settings/shipping-logic';
export {
  SIGNATURE_STATUS_LABEL,
  apiMessage,
  mailtoShareLink,
  shareText,
  signingUrl,
  whatsappShareLink,
} from './signing/signing-logic';
