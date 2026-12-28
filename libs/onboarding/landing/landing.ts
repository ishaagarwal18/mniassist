import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  afterNextRender,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CurrentUserService } from '@autoreach/core/services/current-user.service';
import { ArIcon } from '@autoreach/ui';
import { ArBrand } from '@autoreach/layout/brand';
import { ArLandingAi } from './landing-ai';
import { ArLandingEstimator } from './landing-estimator';
import { ArLandingIndustries } from './landing-industries';
import { ArLandingPlans } from './landing-plans-section';
import { ArLandingFaq } from './landing-faq';
import { INDUSTRY_LINKS } from './public-frame';
import { salesChatUrl } from './sales-chat';
import { ArNewsletterSignup } from './newsletter-signup';
import { socialLinks } from './social-links';
import { cleanAddress, cleanCin } from './company-details';
import { environment } from '@env/environment';
import { startParticles } from './particles';
import { ArLandingShowcase } from './landing-showcase';

@Component({
  selector: 'ar-landing',
  imports: [
    ArNewsletterSignup,
    RouterLink,
    ArIcon,
    ArBrand,
    ArLandingEstimator,
    ArLandingIndustries,
    ArLandingAi,
    ArLandingPlans,
    ArLandingFaq,
    ArLandingShowcase,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landing.html',
  styleUrls: ['./landing.scss', './landing-2.scss', './landing-3.scss', './landing-value.scss', './landing-motion.scss'],
})
export class ArLanding {
  protected readonly signedIn = inject(CurrentUserService).isAuthenticated;
  protected readonly activeSection = signal('');
  protected readonly mobileMenuOpen = signal(false);
  protected readonly activeJourney = signal(0);
  protected readonly year = new Date().getFullYear();
  protected readonly industryLinks = INDUSTRY_LINKS;
  protected readonly salesChat = salesChatUrl(environment.salesWhatsApp);
  protected readonly social = socialLinks(environment.social);
  protected readonly companyAddress = cleanAddress(environment.company.address);
  protected readonly companyCin = cleanCin(environment.company.cin);
  protected readonly sections = [
    { id: 'features', label: 'Daily challenges' },
    { id: 'how', label: 'Customer journey' },
    { id: 'industries', label: 'Industries' },
    { id: 'estimate', label: 'Savings' },
    { id: 'plans', label: 'Plans' },
    { id: 'faq', label: 'FAQ' },
  ];
  protected readonly problems = [
    {
      title: 'Enquiries get scattered',
      text: 'Bring incoming WhatsApp messages into a shared inbox so your team can respond.',
    },
    {
      title: 'Quotes go cold',
      text: 'Track quotations and follow up while the buyer is still evaluating.',
    },
    {
      title: 'Renewals slip by',
      text: 'Keep machine and AMC dates together and schedule renewal reminders.',
    },
    {
      title: 'Payments need chasing',
      text: 'Follow up on overdue invoices and share payment links.',
    },
  ];
  protected readonly journey = [
    {
      title: 'Enquiry',
      text: 'A buyer messages your team about replacement parts. The shared inbox keeps the conversation in one place.',
      example: '“Can you quote for two replacement drives?”',
    },
    {
      title: 'Quotation',
      text: 'Your sales team prepares a quotation and sends it for review.',
      example: 'Quote prepared for two replacement drives.',
    },
    {
      title: 'Follow-up',
      text: 'Track the quote and schedule a reminder to check the buyer’s decision.',
      example: 'Follow-up reminder added to the sales pipeline.',
    },
    {
      title: 'Order',
      text: 'Record the confirmed order and keep the sales history with the customer.',
      example: 'Buyer confirms the order for two drives.',
    },
    {
      title: 'Payment',
      text: 'Share a payment link and track the invoice through collection.',
      example: 'Payment link sent with the invoice.',
    },
    {
      title: 'Renewal',
      text: 'For equipment under an annual maintenance contract, record the renewal date and schedule a reminder.',
      example: 'AMC renewal reminder scheduled for the installed machine.',
    },
  ];
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject(ElementRef);
  private isClickScrolling = false;
  private scrollTimeout?: ReturnType<typeof setTimeout>;

  constructor() {
    const fragment = inject(ActivatedRoute).snapshot.fragment;
    if (fragment) {
      this.activeSection.set(fragment);
      afterNextRender(() => this.scrollTo(fragment));
    }
    afterNextRender(() => {
      this.initScrollSpy();
      this.initSectionMotion();
      this.initEffects();
    });
  }

  private initSectionMotion(): void {
    if (
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('band--entered');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12 },
    );
    document.querySelectorAll('.band').forEach((section) => observer.observe(section));
    this.destroyRef.onDestroy(() => observer.disconnect());
  }
  /** Scroll progress bar, cursor glow and a self-playing customer journey. */
  private initEffects(): void {
    const host: HTMLElement = this.host.nativeElement;
    const canvas = host.querySelector<HTMLCanvasElement>('.lm-particles');
    if (canvas) this.destroyRef.onDestroy(startParticles(canvas));
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      host.style.setProperty('--lm-scroll', String(max > 0 ? window.scrollY / max : 0));
    };
    const onMove = (event: PointerEvent) => {
      const card = (event.target as Element).closest<HTMLElement>('.outcome-card');
      if (!card) return;
      const box = card.getBoundingClientRect();
      card.style.setProperty('--lm-x', `${event.clientX - box.left}px`);
      card.style.setProperty('--lm-y', `${event.clientY - box.top}px`);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    host.addEventListener('pointermove', onMove);
    onScroll();

    let timer: ReturnType<typeof setInterval> | undefined;
    if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      timer = setInterval(() => {
        const journey = host.querySelector('.journey');
        if (!journey || journey.matches(':hover, :focus-within')) return;
        const box = journey.getBoundingClientRect();
        if (box.top > window.innerHeight || box.bottom < 0) return;
        this.activeJourney.update((i) => (i + 1) % this.journey.length);
      }, 3500);
    }

    this.destroyRef.onDestroy(() => {
      window.removeEventListener('scroll', onScroll);
      host.removeEventListener('pointermove', onMove);
      clearInterval(timer);
    });
  }

  private initScrollSpy(): void {
    if (typeof window === 'undefined') return;

    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          this.updateActiveSection();
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    this.destroyRef.onDestroy(() => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      clearTimeout(this.scrollTimeout);
    });

    this.updateActiveSection();
  }

  private updateActiveSection(): void {
    if (typeof window === 'undefined' || this.isClickScrolling) return;

    const scrollY = window.scrollY || window.pageYOffset;

    // When scrolled near the bottom of the page, activate the last section
    const atBottom = window.innerHeight + scrollY >= document.documentElement.scrollHeight - 50;
    if (atBottom) {
      const last = this.sections[this.sections.length - 1];
      if (last && this.activeSection() !== last.id) {
        this.activeSection.set(last.id);
      }
      return;
    }

    // 60px sticky header height + 40px buffer
    const headerOffset = 100;
    let current = '';

    for (const s of this.sections) {
      const el = document.getElementById(s.id);
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (rect.top <= headerOffset) {
        current = s.id;
      } else {
        break;
      }
    }

    if (current !== this.activeSection()) {
      this.activeSection.set(current);
    }
  }

  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.mobileMenuOpen()) this.closeMobileMenu();
  }

  /** Scroll back to the very top (hero section) of the landing page. */
  protected scrollToTop(event?: Event): void {
    if (event) {
      event.preventDefault();
    }
    this.closeMobileMenu();
    this.activeSection.set('');
    this.isClickScrolling = true;
    clearTimeout(this.scrollTimeout);
    this.scrollTimeout = setTimeout(() => {
      this.isClickScrolling = false;
      this.updateActiveSection();
    }, 800);

    const still =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: still ? 'auto' : 'smooth' });
    }
  }

  protected scrollTo(id: string): void {
    this.closeMobileMenu();
    this.activeSection.set(id);
    this.isClickScrolling = true;
    clearTimeout(this.scrollTimeout);
    this.scrollTimeout = setTimeout(() => {
      this.isClickScrolling = false;
      this.updateActiveSection();
    }, 800);

    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  }
}
