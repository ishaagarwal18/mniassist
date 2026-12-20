import { PlanFeature } from '@autoreach/api/billing/plan-feature.enum';
import { PlanEdition } from '@autoreach/api/billing/plan-edition.enum';
import { SubscriptionPlan } from '@autoreach/api/billing/subscription-plan.enum';
import { PLAN_MODULES, UNLIMITED, emptyPlanForm, planToForm, readPlanForm } from './plans-page';

describe('plan form', () => {
  it('lists every module once, by readable name', () => {
    const names = PLAN_MODULES.map((m) => m.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names).toContain('PipelineCrm');
    expect(PLAN_MODULES.find((m) => m.name === 'PipelineCrm')?.label).toBe('Pipeline CRM');
  });

  it('turns the typed form into the plan to save', () => {
    const f = emptyPlanForm();
    f.name = '  Growth Plus ';
    f.rupees = '7,499.50';
    f.contactsUnlimited = true;
    f.features = new Set(['Voice', 'Sms']);
    f.highlights = 'Priority support\n\n Onboarding call ';
    f.isPublic = true;
    const read = readPlanForm(f);
    expect('input' in read).toBe(true);
    if (!('input' in read)) return;
    expect(read.input).toMatchObject({
      name: 'Growth Plus',
      monthlyFeeInPaise: 749950,
      contactLimit: UNLIMITED,
      highlights: ['Priority support', 'Onboarding call'],
      isPublic: true,
    });
    expect(read.input.features.sort()).toEqual([PlanFeature.Voice, PlanFeature.Sms].sort());
  });

  it('says what is wrong before anything is sent', () => {
    const f = emptyPlanForm();
    expect(readPlanForm(f)).toEqual({ problem: expect.stringContaining('name') });
    f.name = 'Solo';
    f.seats = '0';
    expect(readPlanForm(f)).toEqual({ problem: expect.stringContaining('Members') });
    f.seats = '3';
    f.contacts = '50';
    expect(readPlanForm(f)).toEqual({ problem: expect.stringContaining('Contacts') });
  });

  it('reads the marketing email ceiling: empty is the default, otherwise a sensible number', () => {
    const f = emptyPlanForm();
    f.name = 'Solo';
    f.contactsUnlimited = true;
    const read = (ceiling: string) => {
      f.emailCeiling = ceiling;
      return readPlanForm(f);
    };
    expect(read('')).toMatchObject({ input: { emailDailyCeiling: null } });
    expect(read(' 5000 ')).toMatchObject({ input: { emailDailyCeiling: 5000 } });
    expect(read('0')).toEqual({ problem: expect.stringContaining('Emails a day') });
    expect(read('2000000')).toEqual({ problem: expect.stringContaining('Emails a day') });
    expect(read('many')).toEqual({ problem: expect.stringContaining('Emails a day') });
  });

  it('opens an existing plan with unlimited limits ticked', () => {
    const f = planToForm({
      id: 'p1',
      name: 'Enterprise',
      builtIn: SubscriptionPlan.Enterprise,
      basePlan: SubscriptionPlan.Enterprise,
      monthlyFeeInPaise: 2499900,
      includedAgentSeats: 50,
      channelLimit: 20,
      contactLimit: UNLIMITED,
      features: ['Sso'],
      highlights: ['Dedicated manager'],
      isPublic: true,
      sortOrder: 30,
      isArchived: false,
      edition: PlanEdition.General,
      workspaceCount: 2,
      isCurrent: false,
    });
    expect(f.contactsUnlimited).toBe(true);
    expect(f.rupees).toBe('24999');
    expect(f.highlights).toBe('Dedicated manager');
    expect(f.features.has('Sso')).toBe(true);
  });
});
