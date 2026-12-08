import { DecisionRole } from '@autoreach/api/contacts';
import { withOptionNames } from '../pick-lists/option-names';

export const DECISION_ROLES = withOptionNames('contact.decision-role', [
  { value: DecisionRole.Maintenance, label: 'Maintenance' },
  { value: DecisionRole.Purchase, label: 'Purchase' },
  { value: DecisionRole.Engineering, label: 'Engineering' },
  { value: DecisionRole.PlantHead, label: 'Plant head' },
  { value: DecisionRole.Dealer, label: 'Dealer' },
] as const);
