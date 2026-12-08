import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { CampaignService } from '@autoreach/api/campaigns/campaign.service';
import { TemplateService } from '@autoreach/api/messaging/template.service';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArAbTestPage, abTestProblem } from './ab-test-page';

const v = (label: string, templateId: string, weight = 1) => ({ label, templateId, weight });

describe('abTestProblem', () => {
  it('accepts two labelled variants with different templates', () => {
    expect(abTestProblem([v('A', 't1'), v('B', 't2')], 20)).toBeNull();
  });

  it('needs at least two variants', () => {
    expect(abTestProblem([v('A', 't1')], 20)).toMatch(/two variants/);
  });

  it('needs a label and template on every variant', () => {
    expect(abTestProblem([v('A', 't1'), v(' ', 't2')], 20)).toMatch(/label and a template/);
    expect(abTestProblem([v('A', 't1'), v('B', '')], 20)).toMatch(/label and a template/);
  });

  it('refuses the same template twice', () => {
    expect(abTestProblem([v('A', 't1'), v('B', 't1')], 20)).toMatch(/different template/);
  });

  it('refuses a zero weight', () => {
    expect(abTestProblem([v('A', 't1'), v('B', 't2', 0)], 20)).toMatch(/weight/);
  });

  it('keeps the test audience between 1 and 100%', () => {
    expect(abTestProblem([v('A', 't1'), v('B', 't2')], 0)).toMatch(/1–100%/);
    expect(abTestProblem([v('A', 't1'), v('B', 't2')], 101)).toMatch(/1–100%/);
    expect(abTestProblem([v('A', 't1'), v('B', 't2')], 100)).toBeNull();
  });
});

@Component({ selector: 'ar-topbar', template: '' })
class TestTopbar {}

describe('ArAbTestPage template choices', () => {
  it('does not offer authentication templates as variants', async () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => 'c-1' } } } },
        {
          provide: CampaignService,
          useValue: {
            get: () => of({ id: 'c-1', channelId: 'ch-1', state: 0 }),
            getAbTestReport: () => throwError(() => new Error('none')),
          },
        },
        {
          provide: TemplateService,
          useValue: {
            getList: () =>
              of({
                items: [
                  { id: 't1', name: 'spring_offer', category: 1 },
                  { id: 't2', name: 'login_code', category: 3 },
                ],
                totalCount: 2,
              }),
          },
        },
        { provide: ToastService, useValue: { error: () => {}, success: () => {} } },
      ],
    });
    TestBed.overrideComponent(ArAbTestPage, {
      remove: { imports: [ArTopbar] },
      add: { imports: [TestTopbar] },
    });
    const fixture = TestBed.createComponent(ArAbTestPage);
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('spring_offer');
    expect(text).not.toContain('login_code');
  });
});
