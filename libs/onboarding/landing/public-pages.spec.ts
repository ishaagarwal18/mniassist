import { environment } from '@env/environment';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, describe, expect, it, onTestFinished } from 'vitest';
import { CurrentUserService } from '@autoreach/core/services/current-user.service';
import { ArWhatsNew, RELEASES } from '@autoreach/platform';
import { ArComparisonPage, COMPARISON_PAGES, ComparisonSlug } from './comparison-page';
import { editionContact } from './edition-page';
import { ArIndustryPage, INDUSTRY_PAGES } from './industry-page';
import { ArResourcesPage, CALL_SCRIPTS } from './resources-page';
import { ArRoiCalculator } from './roi-calculator';
import { ArSecurityPage } from './security-page';
import { ArSolutionPage, SolutionSlug } from './solution-page';

function setUp(
  segment: string | null = null,
  solution?: SolutionSlug,
  comparison?: ComparisonSlug,
) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: CurrentUserService, useValue: { isAuthenticated: signal(false) } },
      {
        provide: ActivatedRoute,
        useValue: {
          paramMap: of(convertToParamMap(segment ? { segment } : {})),
          data: of({ solution, comparison }),
        },
      },
    ],
  });
}

describe('Public pages', () => {
  afterEach(() => TestBed.resetTestingModule());

  async function solutionText(slug: SolutionSlug) {
    setUp(null, slug);
    const fixture = TestBed.createComponent(ArSolutionPage);
    fixture.detectChanges();
    await fixture.whenStable();
    return (fixture.nativeElement as HTMLElement).textContent!;
  }

  it('the AMC renewals page walks through a renewal and names the plan', async () => {
    const text = await solutionText('amc-renewals');
    expect(text).toContain('Never miss an AMC renewal.');
    expect(text).toContain('You review it before it goes out.');
    expect(text).toContain('Pro (₹9,999');
  });

  it('each comparison says when the other choice is enough and links to the other two', async () => {
    for (const slug of Object.keys(COMPARISON_PAGES) as ComparisonSlug[]) {
      TestBed.resetTestingModule();
      setUp(null, undefined, slug);
      const fixture = TestBed.createComponent(ArComparisonPage);
      fixture.detectChanges();
      await fixture.whenStable();
      const page = fixture.nativeElement as HTMLElement;

      expect(page.textContent).toContain(COMPARISON_PAGES[slug].enough);
      expect(page.querySelectorAll('nav[aria-label="Other comparisons"] a')).toHaveLength(2);
    }
  });

  it('the security page says where data is and how to report a problem', () => {
    setUp();
    const fixture = TestBed.createComponent(ArSecurityPage);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.textContent).toContain('Mumbai, India');
    expect(page.querySelector('a[href="mailto:admin@mniassist.com"]')).not.toBeNull();
  });

  it('the resources page offers the tracker and every call script', () => {
    setUp();
    const fixture = TestBed.createComponent(ArResourcesPage);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector('a[download]')?.getAttribute('href')).toBe(
      'downloads/amc-renewal-tracker.csv',
    );
    for (const script of CALL_SCRIPTS) expect(page.textContent).toContain(script.when);
  });

  it('the collection calls page states the limits and says the caller is an AI', async () => {
    const text = await solutionText('collection-calls');
    expect(text).toContain('9 am to 9 pm India time');
    expect(text).toContain('It says it is an AI');
    expect(text).toContain('Pro (₹9,999');
  });

  it('the WhatsApp quotations page shows follow-ups as due, not sent for you', async () => {
    const text = await solutionText('whatsapp-quotations');
    expect(text).toContain('Send quotations on WhatsApp.');
    expect(text).toContain('which follow-ups are due');
    expect(text).toContain('CRM edition');
  });

  it('an edition with no plans offers WhatsApp, or email where no number is set', () => {
    expect(editionContact('https://wa.me/910000000000').label).toBe('Talk to us on WhatsApp');
    expect(editionContact(null).url).toBe('mailto:admin@mniassist.com');
  });

  it('the ROI calculator starts with our AI rate and estimates with the Pro plan', async () => {
    // The development and staging settings have no sales number, which hides the send link.
    const number = environment.salesWhatsApp;
    environment.salesWhatsApp = '+919800000000';
    onTestFinished(() => {
      environment.salesWhatsApp = number;
    });
    setUp();
    const fixture = TestBed.createComponent(ArRoiCalculator);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    // 6,000 min at the starting ₹4: ₹42,000 saved, less ₹24,000 and Pro ₹9,999.
    expect(root.textContent!.replace(/\s+/g, ' ')).toContain('Saves ₹8,001 a month');
    expect(root.textContent).toContain('pays for itself from about 1,111 calls a month');
    expect(root.querySelector('select')!.textContent).toContain('Pro');
    expect(root.querySelector('select')!.textContent).not.toContain('Growth'); // no AI voice on Growth

    const rate = root.querySelector('input[name="rate"]') as HTMLInputElement;
    rate.value = '2';
    rate.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    // 2,000 calls: 1,400 handled × 6 min × ₹300/h = ₹42,000, less 6,000 min × ₹2 and Pro ₹9,999.
    expect(root.textContent).toContain('Saves ₹20,001 a month');
    const send = root.querySelector<HTMLAnchorElement>('a[href^="https://wa.me/"][href*="ROI"]')!;
    expect(decodeURIComponent(send.href)).toContain('Net saving: ₹20,001');
    expect(root.textContent).toContain('Log in');
  });

  it('shows an industry page by its address, and the list for an unknown one', async () => {
    setUp('distributors');
    let fixture = TestBed.createComponent(ArIndustryPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    let text = (fixture.nativeElement as HTMLElement).textContent!;
    expect(text).toContain('Distributors and dealers');
    expect(text).toContain('Payment collections');
    expect(text).toContain('Work out your saving');
    expect(text).toContain('What each person gets');
    expect(text).toContain('Service head');
    TestBed.resetTestingModule();

    setUp('bakeries');
    fixture = TestBed.createComponent(ArIndustryPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    text = (fixture.nativeElement as HTMLElement).textContent!;
    for (const p of INDUSTRY_PAGES) expect(text).toContain(p.name);
  });

  it('shows the system integrators page with original content and enhanced visuals', async () => {
    setUp('system-integrators');
    const fixture = TestBed.createComponent(ArIndustryPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent!;

    // Headline & Intro
    expect(text).toContain('Quote faster, follow up every enquiry, and never miss an AMC renewal.');
    expect(text).toContain('You quote, install and service equipment for other businesses');

    // Problems
    expect(text).toContain('Sound familiar?');
    expect(text).toContain(
      'Enquiries arrive on WhatsApp, calls and email, and some never get a quote.',
    );
    expect(text).toContain('Quotations go out, then nobody follows up.');
    expect(text).toContain(
      'Renewals depend on someone remembering which customer’s AMC ends this month.',
    );

    // Uses
    expect(text).toContain('What MNI Assist does for you');
    expect(text).toContain('Enquiries to quotations');
    expect(text).toContain('Installed base');
    expect(text).toContain('AI agent for enquiries');
    expect(text).toContain('AI renewal calls');

    // Playbooks & Plan
    expect(text).toContain('Ready AI agents for you');
    expect(text).toContain('Lead qualification');
    expect(text).toContain('Service and renewal reminders');
    expect(text).toContain('Appointment booking');
    expect(text).toContain('Pro (₹9,999 a month, excluding GST)');

    // Pitch & CTAs
    expect(text).toContain(
      'Every quotation you send has a follow-up behind it, and every AMC renewal gets a call on time.',
    );
    expect(text).toContain('Start a 14-day free trial');
    expect(text).toContain('Work out your saving');
  });

  it('shows the machine OEMs page with original content and enhanced visuals', async () => {
    setUp('oems');
    const fixture = TestBed.createComponent(ArIndustryPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent!;

    expect(text).toContain('Machine OEMs');
    expect(text).toContain('Keep the customer for the machine’s whole life.');
    expect(text).toContain('AMC and calibration dates live in spreadsheets.');
    expect(text).toContain('AMC and calibration campaigns');
    expect(text).toContain('Support and service desk');
    expect(text).toContain('Start a 14-day free trial');
    expect(text).toContain('Work out your saving');
  });

  it('shows the distributors and dealers page with original content and enhanced visuals', async () => {
    setUp('distributors');
    const fixture = TestBed.createComponent(ArIndustryPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent!;

    expect(text).toContain('Distributors and dealers');
    expect(text).toContain('Answer faster than the next supplier, and get paid sooner.');
    expect(text).toContain('Dealers ask for prices and stock, and wait for a reply.');
    expect(text).toContain('WhatsApp catalogue');
    expect(text).toContain('Payment collections');
    expect(text).toContain('Growth (₹4,999 a month, excluding GST)');
    expect(text).toContain('Start a 14-day free trial');
    expect(text).toContain('Work out your saving');
  });

  it('every industry page says AI voice agents need Pro', () => {
    for (const p of INDUSTRY_PAGES) expect(p.planFit).toContain('Pro');
  });

  it('what’s new lists releases newest first', async () => {
    setUp();
    TestBed.overrideComponent(ArWhatsNew, { set: { imports: [] } });
    const dates = RELEASES.map((r) => r.date);
    expect([...dates].sort().reverse()).toEqual(dates);
  });
});
