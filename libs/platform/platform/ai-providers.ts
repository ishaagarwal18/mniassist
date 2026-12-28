import { RestService } from '@abp/ng.core';
import {
  ChangeDetectionStrategy,
  Component,
  Injectable,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArButton } from '@autoreach/ui/button';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { ArState } from '@autoreach/ui/state';

export interface AiProviderStatus {
  key: string;
  name: string;
  configured: boolean;
  configKey: string;
  inUse: boolean;
  /** Switched on by the platform administrator; a provider switched off is never used, even with its key set. */
  enabled?: boolean;
  /** The on/off switch applies (false for Voyage AI). */
  switchable?: boolean;
  usedFor?: string;
  keyUrl?: string | null;
  /** The keys that can be saved on this page; values are never sent back (except an account id). */
  fields?: AiProviderKeyField[];
}

export interface AiProviderKeyField {
  field: string;
  label: string;
  /** Saved on this page (the platform secret store). */
  saved: boolean;
  /** An account id, shown back as typed; null for secrets. */
  value?: string | null;
}

export interface AiProviderSettings {
  analysisProvider: 'auto' | 'openai' | 'anthropic';
  analysisSource: 'setting' | 'config' | 'default';
  effectiveModel?: string | null;
  providers: AiProviderStatus[];
  /** A voice agent whose speech engine can't start, or fails during a call, switches to the other engine. */
  voiceEngineFallback: boolean;
  /** The engines the call relay can run now ('realtime', 'pipeline'). */
  voiceEngines: string[];
  /** What AI calls cost the platform, for each call's estimated cost. */
  voiceCostRates: VoiceCostRates;
  /** The most AI uses one workspace may make in an Indian month; 0 is no limit. */
  monthlyCallCap: number;
}

/** AI call rates in paise: per million tokens, per minute, or per 1,000 characters spoken. */
export interface VoiceCostRates {
  realtimeInputPerMillion: number;
  realtimeOutputPerMillion: number;
  economyInputPerMillion: number;
  economyOutputPerMillion: number;
  chatInputPerMillion: number;
  chatOutputPerMillion: number;
  speechToTextPerMinute: number;
  textToSpeechPerThousandCharacters: number;
  whatsAppPerMinute: number;
  exotelPerMinute: number;
  sipPerMinute: number;
}

/** The rate fields in the order the page shows them. */
const RATE_FIELDS: { key: keyof VoiceCostRates; label: string; unit: string }[] = [
  {
    key: 'realtimeInputPerMillion',
    label: 'Speech to speech, best quality: input',
    unit: 'per 1M tokens',
  },
  {
    key: 'realtimeOutputPerMillion',
    label: 'Speech to speech, best quality: output',
    unit: 'per 1M tokens',
  },
  {
    key: 'economyInputPerMillion',
    label: 'Speech to speech, lower cost: input',
    unit: 'per 1M tokens',
  },
  {
    key: 'economyOutputPerMillion',
    label: 'Speech to speech, lower cost: output',
    unit: 'per 1M tokens',
  },
  { key: 'chatInputPerMillion', label: 'Speech pipeline chat model: input', unit: 'per 1M tokens' },
  {
    key: 'chatOutputPerMillion',
    label: 'Speech pipeline chat model: output',
    unit: 'per 1M tokens',
  },
  { key: 'speechToTextPerMinute', label: 'Speech to text', unit: 'per minute' },
  {
    key: 'textToSpeechPerThousandCharacters',
    label: 'Text to speech',
    unit: 'per 1,000 characters',
  },
  { key: 'whatsAppPerMinute', label: 'WhatsApp calls you place', unit: 'per minute' },
  { key: 'exotelPerMinute', label: 'Exotel phone line', unit: 'per minute' },
  { key: 'sipPerMinute', label: 'SIP trunk', unit: 'per minute' },
];

@Injectable({ providedIn: 'root' })
export class AiProviderSettingsService {
  private readonly rest = inject(RestService);
  get() {
    return this.rest.request<never, AiProviderSettings>(
      { method: 'GET', url: '/api/auto-reach/ai-provider-settings' },
      { apiName: 'AutoReach' },
    );
  }
  /** A null provider keeps the current analysis choice. */
  /** A null provider keeps the current analysis choice; undefined switches keep the current on/off switches. */
  update(
    analysisProvider: string | null,
    voiceEngineFallback: boolean,
    voiceCostRates?: VoiceCostRates,
    disabledProviders?: string[],
    monthlyCallCap?: number,
  ) {
    return this.rest.request<unknown, AiProviderSettings>(
      {
        method: 'PUT',
        url: '/api/auto-reach/ai-provider-settings',
        body: {
          analysisProvider,
          voiceEngineFallback,
          voiceCostRates,
          disabledProviders,
          monthlyCallCap,
        },
      },
      { apiName: 'AutoReach' },
    );
  }
  /** Saves (empty values keep what is saved) or removes one provider's keys. */
  setKeys(provider: string, values: Record<string, string | null>, clear: string[] = []) {
    return this.rest.request<unknown, AiProviderSettings>(
      {
        method: 'POST',
        url: '/api/auto-reach/ai-provider-settings/set-keys',
        body: { provider, values, clear },
      },
      { apiName: 'AutoReach' },
    );
  }
}

/**
 * The platform's AI choices: which model does analysis work (after-call analysis, agent drafting and review), and which provider
 * keys the server holds. Keys are stored in the server's secret storage, never here; this page only says whether each is present.
 */
@Component({
  selector: 'ar-ai-providers',
  imports: [FormsModule, RouterLink, ArTopbar, ArButton, ArState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="AI providers"
      help="Which AI models the platform uses, and which provider keys are set."
    />
    <main class="providers">
      @if (error()) {
        <p role="alert">{{ error() }}</p>
      }
      @if (settings(); as s) {
        <section class="card" aria-labelledby="ai-analysis">
          <h2 id="ai-analysis">Analysis model</h2>
          <p>
            Used for after-call analysis, drafting voice agents with AI and reviewing them before
            publishing. If the chosen provider has no key, the other one is used.
          </p>
          <div class="row">
            <label class="ar-field"
              ><span>Provider</span>
              <select
                class="ar-field__input"
                [ngModel]="choice()"
                (ngModelChange)="choice.set($event)"
                [disabled]="busy()"
              >
                <option value="auto">Automatic (OpenAI when it has a key)</option>
                <option value="openai">OpenAI</option>
                <option value="anthropic">Anthropic</option>
              </select></label
            >
            <button
              ar-button
              type="button"
              [disabled]="
                busy() || (choice() === s.analysisProvider && s.analysisSource === 'setting')
              "
              (click)="save()"
            >
              {{ busy() ? 'Saving…' : 'Save' }}
            </button>
          </div>
          <p role="status">
            @if (s.effectiveModel) {
              In use now: <strong translate="no">{{ s.effectiveModel }}</strong
              >.
            } @else {
              No analysis model is available: neither OpenAI nor Anthropic has a key.
            }
            @if (s.analysisSource === 'config') {
              Chosen by the server configuration until you save a choice here.
            }
          </p>
          @if (saved()) {
            <p role="status">Saved.</p>
          }
        </section>

        <section class="card" aria-labelledby="ai-fallback">
          <h2 id="ai-fallback">Voice engine fallback</h2>
          <p>
            Each voice agent speaks with one engine: speech to speech (OpenAI realtime) or the
            speech pipeline (Deepgram and ElevenLabs). With fallback on, an agent whose engine can't
            start uses the other one instead of sending the call to people, and an engine that fails
            during a call hands the conversation over to the other once. The caller hears a short
            apology.
          </p>
          <div class="row">
            <label class="check"
              ><input
                type="checkbox"
                [ngModel]="fallback()"
                (ngModelChange)="fallback.set($event)"
                [disabled]="busy()"
              />
              Switch to the other engine when an agent's engine fails</label
            >
            <button
              ar-button
              type="button"
              [disabled]="busy() || fallback() === s.voiceEngineFallback"
              (click)="save()"
            >
              {{ busy() ? 'Saving…' : 'Save' }}
            </button>
          </div>
          <p role="status">
            @if (s.voiceEngines.length === 0) {
              The call relay runs no voice engine now, so there is no engine to switch to.
            } @else if (s.voiceEngines.length < 2) {
              The call relay can run only speech to speech now, so there is no engine to switch to
              until it has the speech pipeline's keys.
            } @else {
              The call relay can run both engines.
            }
          </p>
        </section>

        <section class="card" aria-labelledby="ai-rates">
          <h2 id="ai-rates">Call cost rates</h2>
          <p>
            Each AI call shows an estimated cost worked out from these rates when it ends. They
            start as estimates from the providers' list prices; enter the rates on your bills. A
            changed rate applies to calls that end after you save it.
          </p>
          <div class="rates">
            @for (f of rateFields; track f.key) {
              <label class="ar-field"
                ><span
                  >{{ f.label }} <small>(₹ {{ f.unit }})</small></span
                >
                <input
                  class="ar-field__input"
                  type="number"
                  min="0"
                  max="1000000"
                  step="0.01"
                  [ngModel]="rates()[f.key]"
                  (ngModelChange)="setRate(f.key, $event)"
                  [disabled]="busy()"
              /></label>
            }
          </div>
          <div class="row">
            <button ar-button type="button" [disabled]="busy()" (click)="saveRates()">
              {{ busy() ? 'Saving…' : 'Save rates' }}
            </button>
          </div>
          @if (ratesError()) {
            <p role="alert">{{ ratesError() }}</p>
          }
          @if (ratesSaved()) {
            <p role="status">Rates saved.</p>
          }
        </section>

        <section class="card" aria-labelledby="ai-limit">
          <h2 id="ai-limit">AI use limit</h2>
          <p>
            The most AI uses one workspace may make in an Indian month: replies from the assistant,
            report summaries, document and card reading and the rest. The AI is paid for by the
            platform, not by a workspace's wallet, so this stops one workspace running up the bill.
            0 means no limit. When a workspace reaches it, AI features say so and start again next
            month; replies already sent are not affected.
          </p>
          <label class="ar-field"
            ><span>Uses per workspace each month</span>
            <input
              class="ar-field__input"
              type="number"
              min="0"
              max="100000000"
              step="1"
              [ngModel]="callCap()"
              (ngModelChange)="setCallCap($event)"
              [disabled]="busy()"
          /></label>
          <div class="row">
            <button ar-button type="button" [disabled]="busy()" (click)="saveCallCap()">
              {{ busy() ? 'Saving…' : 'Save limit' }}
            </button>
          </div>
          @if (capSaved()) {
            <p role="status">Limit saved.</p>
          }
        </section>

        <section class="card" aria-labelledby="ai-keys">
          <h2 id="ai-keys">Provider keys</h2>
          <p>
            Each key is either saved below (kept in the platform's secret storage and never shown
            again) or set on the server under the setting name shown. A key saved here wins; remove
            it to go back to the server's.
          </p>
          <div class="scroll">
            <table class="keys">
              <thead>
                <tr>
                  <th scope="col">Provider</th>
                  <th scope="col">Key</th>
                  <th scope="col">Used for</th>
                  <th scope="col">Setting name</th>
                  <th scope="col">On</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                @for (p of s.providers; track p.key) {
                  <tr>
                    <th scope="row" translate="no">{{ p.name }}</th>
                    <td [class.missing]="!p.configured">{{ p.configured ? 'Set' : 'Not set' }}</td>
                    <td>{{ p.usedFor || usage[p.key] }}{{ p.inUse ? '' : ' (not used yet)' }}</td>
                    <td>
                      <code translate="no">{{ p.configKey }}</code>
                    </td>
                    <td>
                      @if (p.switchable === false) {
                        <span class="muted">Always on</span>
                      } @else {
                        <label
                          class="switch"
                          [attr.title]="p.enabled === false ? 'Switched off' : 'Switched on'"
                        >
                          <input
                            type="checkbox"
                            role="switch"
                            [checked]="p.enabled !== false"
                            [disabled]="busy()"
                            [attr.aria-label]="'Use ' + p.name"
                            (change)="setProviderOn(p, $any($event.target).checked, $event)"
                          />
                          <span>{{ p.enabled === false ? 'Off' : 'On' }}</span>
                        </label>
                      }
                    </td>
                    <td class="act">
                      @if (p.enabled === false) {
                        <span class="badge badge--off">Switched off</span>
                      } @else if (p.key === 'openai' || p.key === 'anthropic') {
                        @if (activeAnalysis() === p.key) {
                          <span class="badge badge--on">Active for analysis</span>
                        } @else {
                          <button
                            ar-button
                            type="button"
                            [disabled]="busy() || !p.configured"
                            [attr.title]="p.configured ? null : 'Set this provider’s key first'"
                            (click)="useForAnalysis(p.key)"
                          >
                            Use for analysis
                          </button>
                        }
                      } @else if (p.key === 'voyage') {
                        <a routerLink="/settings/ai-assistant" class="link"
                          >AI assistant knowledge</a
                        >
                      } @else if (p.configured) {
                        <a routerLink="/calls/ai-agents" class="link">Choose per voice agent</a>
                      } @else {
                        <button type="button" class="link linkbtn" (click)="goToKeys(p)">
                          Key needed
                        </button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <p>
            A provider switched off is never used, even with its key set. Switching OpenAI off also
            stops AI voice calls: both voice engines use it.
          </p>
          <p>
            Deepgram and ElevenLabs run the speech pipeline; Sarvam AI and Bhashini give voice
            agents Indian-language speech on phone calls. These four are used by the call relay: a
            key saved here reaches it within about a minute, and shows as set once the relay reports
            it.
          </p>
        </section>

        <section class="card" aria-labelledby="ai-enter">
          <h2 id="ai-enter">Enter or change keys</h2>
          <p>
            Paste a key and save. Saved keys are never shown again; leave a box empty to keep the
            saved one.
          </p>
          <div class="keyform">
            @for (p of s.providers; track p.key) {
              <form
                class="keyrow"
                [id]="'keys-' + p.key"
                (submit)="saveKeys(p, $event)"
                [attr.aria-label]="p.name + ' keys'"
              >
                <div class="keyhead">
                  <strong translate="no">{{ p.name }}</strong>
                  <span class="badge" [class.badge--on]="keyState(p) !== 'Not set'">{{
                    keyState(p)
                  }}</span>
                  @if (keyUrl(p); as url) {
                    <a class="link" [href]="url" target="_blank" rel="noopener">Get a key</a>
                  }
                </div>
                <div class="keyfields">
                  @for (f of fieldsOf(p); track f.field) {
                    <label class="ar-field" [for]="'k-' + p.key + '-' + f.field">
                      <span class="ar-field__label"
                        >{{ f.label }}
                        @if (f.saved) {
                          <span class="ar-field__opt"
                            >(saved{{ f.value ? '' : ', leave empty to keep it' }})</span
                          >
                        }
                      </span>
                      <input
                        class="ar-field__input"
                        [id]="'k-' + p.key + '-' + f.field"
                        [type]="f.field === 'userId' ? 'text' : 'password'"
                        autocomplete="off"
                        spellcheck="false"
                        [value]="f.value ?? ''"
                        (input)="draft(p.key, f.field, $any($event.target).value)"
                      />
                    </label>
                  }
                </div>
                <div class="keyactions">
                  <button ar-button type="submit" [disabled]="busy() || !hasDraft(p.key)">
                    Save
                  </button>
                  @if (hasSaved(p)) {
                    <button
                      ar-button
                      type="button"
                      variant="quiet"
                      [disabled]="busy()"
                      (click)="clearKeys(p)"
                    >
                      Remove saved key
                    </button>
                  }
                </div>
              </form>
            }
          </div>
        </section>
      } @else if (!error()) {
        <ar-state [loading]="true" />
      }
    </main>
  `,
  styles: `
    .linkbtn {
      padding: 0;
      border: 0;
      background: none;
      font: inherit;
      cursor: pointer;
      text-decoration: underline;
    }
    .keyform {
      display: grid;
      gap: var(--ar-space-3);
    }
    .keyrow {
      display: grid;
      gap: var(--ar-space-2);
      padding: var(--ar-space-3);
      border: 1px solid var(--ar-line, #d5dbe3);
      border-radius: var(--ar-radius-inset);
    }
    .keyhead {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ar-space-2h);
      align-items: center;
    }
    .keyfields {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr));
      gap: var(--ar-space-2) var(--ar-space-3);
    }
    .keyactions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ar-space-2);
    }
    .muted {
      color: var(--ar-ink-500, #5b6675);
    }
    .providers {
      padding: var(--ar-space-4);
      display: grid;
      gap: var(--ar-space-4);
    }
    .card {
      background: var(--ar-surface-100);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-inset);
      padding: var(--ar-space-3) var(--ar-space-4);
      min-width: 0;
    }
    .card h2 {
      font-size: 1.05em;
      margin: 0 0 var(--ar-space-2);
    }
    .row {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ar-space-2);
      align-items: flex-end;
    }
    .check {
      display: inline-flex;
      gap: var(--ar-space-2);
      align-items: center;
      min-width: 0;
    }
    .rates {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
      gap: var(--ar-space-2) var(--ar-space-4);
      margin-bottom: var(--ar-space-2);
    }
    .act {
      white-space: nowrap;
    }
    .badge {
      display: inline-block;
      padding: var(--ar-space-0h) var(--ar-space-2);
      border-radius: var(--ar-radius-chip);
      font: 600 var(--ar-fs-xs) var(--ar-font-sans);
    }
    .badge--off {
      background: var(--ar-bg-100);
      color: var(--ar-ink-500);
    }
    .switch {
      display: inline-flex;
      align-items: center;
      gap: var(--ar-space-1h);
      cursor: pointer;
    }
    .badge--on {
      background: var(--ar-green-100);
      color: var(--ar-good-700, #067647);
    }
    .link {
      color: var(--ar-blue-600, #2563eb);
      font-size: var(--ar-fs-sm);
    }
    .rates .ar-field {
      min-width: 0;
    }
    .row .ar-field {
      flex: 0 1 320px;
      min-width: 0;
    }
    .scroll {
      overflow-x: auto;
    }
    .keys {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.9em;
    }
    .keys th,
    .keys td {
      border-bottom: 1px solid var(--ar-line-200);
      padding: var(--ar-space-1h) var(--ar-space-2);
      text-align: start;
      vertical-align: top;
    }
    .missing {
      color: var(--ar-ink-500);
    }
    code {
      overflow-wrap: anywhere;
    }
  `,
})
export class ArAiProviders implements OnInit {
  private readonly api = inject(AiProviderSettingsService);
  private readonly toasts = inject(ToastService);
  protected readonly settings = signal<AiProviderSettings | null>(null);
  protected readonly choice = signal<string>('auto');
  protected readonly fallback = signal(true);
  protected readonly busy = signal(false);
  protected readonly saved = signal(false);
  protected readonly error = signal('');
  protected readonly rateFields = RATE_FIELDS;
  /** The rates as entered, in rupees. */
  protected readonly rates = signal<Record<string, number | null>>({});
  protected readonly ratesSaved = signal(false);
  protected readonly ratesError = signal('');
  /**
   * The provider doing analysis now: the saved choice, or on Automatic, OpenAI when it has a key, else
   * Anthropic (the server's own rule, AnalysisModelChooser).
   */
  protected readonly activeAnalysis = computed<string | null>(() => {
    const s = this.settings();
    if (!s) return null;
    const has = (k: string) =>
      s.providers.some((p) => p.key === k && p.configured && p.enabled !== false);
    if (s.analysisProvider === 'openai' || s.analysisProvider === 'anthropic')
      return has(s.analysisProvider)
        ? s.analysisProvider
        : has('openai')
          ? 'openai'
          : has('anthropic')
            ? 'anthropic'
            : null;
    return has('openai') ? 'openai' : has('anthropic') ? 'anthropic' : null;
  });

  private readonly dialogs = inject(ConfirmService);

  /** A provider's on/off switch, saved at once. Switching OpenAI off is confirmed first: it stops AI voice calls. */
  protected async setProviderOn(p: AiProviderStatus, on: boolean, event: Event): Promise<void> {
    const box = event.target as HTMLInputElement;
    const s = this.settings();
    if (!s || this.busy()) {
      box.checked = !on;
      return;
    }
    if (!on && p.key === 'openai') {
      const ok = await this.dialogs.confirm({
        title: 'Switch OpenAI off?',
        message:
          'AI voice calls stop while OpenAI is off: both voice engines use it. Analysis moves to Anthropic if it has a key.',
        confirmText: 'Switch off',
        tone: 'danger',
      });
      if (!ok) {
        box.checked = true;
        return;
      }
    }
    const disabled = s.providers
      .filter((x) => (x.key === p.key ? !on : x.enabled === false))
      .map((x) => x.key);
    this.busy.set(true);
    this.error.set('');
    try {
      this.show(await firstValueFrom(this.api.update(null, this.fallback(), undefined, disabled)));
      this.toasts.success(`${p.name} switched ${on ? 'on' : 'off'}.`, 'Saved');
    } catch {
      box.checked = !on;
      const msg = 'The switch could not be saved.';
      this.error.set(msg);
      this.toasts.error(msg, 'Not saved');
    } finally {
      this.busy.set(false);
    }
  }

  /** "Use for analysis" in the providers table: the same choice as the Provider list above, saved at once. */
  protected async useForAnalysis(key: string): Promise<void> {
    this.choice.set(key);
    await this.save();
  }

  protected readonly usage: Record<string, string> = {
    openai: 'Voice calls, analysis, voice previews',
    anthropic: 'Analysis, assistant',
    sarvam: 'Indian-language speech',
    elevenlabs: 'Text-to-speech',
    deepgram: 'Speech-to-text',
    bhashini: 'Indian-language speech',
  };

  async ngOnInit(): Promise<void> {
    try {
      this.show(await firstValueFrom(this.api.get()));
    } catch {
      this.error.set('The AI settings could not be loaded.');
    }
  }

  private show(settings: AiProviderSettings): void {
    this.settings.set(settings);
    this.choice.set(settings.analysisProvider);
    this.fallback.set(settings.voiceEngineFallback);
    this.callCap.set(settings.monthlyCallCap ?? 0);
    const rupees: Record<string, number> = {};
    for (const f of RATE_FIELDS) rupees[f.key] = (settings.voiceCostRates?.[f.key] ?? 0) / 100;
    this.rates.set(rupees);
  }

  protected readonly callCap = signal<number | null>(0);
  protected readonly capSaved = signal(false);

  protected setCallCap(value: number | string | null): void {
    this.callCap.set(value === '' || value == null ? null : Number(value));
    this.capSaved.set(false);
  }

  protected async saveCallCap(): Promise<void> {
    const s = this.settings();
    const cap = this.callCap();
    if (this.busy() || !s) return;
    if (cap == null || !Number.isInteger(cap) || cap < 0 || cap > 100_000_000) {
      this.toasts.warning('Enter a whole number from 0 up, where 0 means no limit.');
      return;
    }
    this.busy.set(true);
    try {
      this.show(
        await firstValueFrom(
          this.api.update(null, s.voiceEngineFallback, undefined, undefined, cap),
        ),
      );
      this.capSaved.set(true);
      this.toasts.success('AI use limit saved.', 'Saved');
    } catch {
      this.toasts.error('The limit could not be saved.', 'Not saved');
    } finally {
      this.busy.set(false);
    }
  }

  protected setRate(key: string, value: number | string | null): void {
    const rate = value === '' || value == null ? null : Number(value);
    this.rates.update((r) => ({ ...r, [key]: rate }));
    this.ratesSaved.set(false);
  }

  /** Each provider's key boxes, used when the API does not list them (an API from before keys could be entered here). */
  private static readonly KEY_FIELDS: Record<string, { fields: [string, string][]; url: string }> =
    {
      openai: { fields: [['apiKey', 'API key']], url: 'https://platform.openai.com/api-keys' },
      anthropic: {
        fields: [['apiKey', 'API key']],
        url: 'https://console.anthropic.com/settings/keys',
      },
      voyage: { fields: [['apiKey', 'API key']], url: 'https://dashboard.voyageai.com/' },
      sarvam: { fields: [['apiKey', 'API subscription key']], url: 'https://dashboard.sarvam.ai/' },
      elevenlabs: {
        fields: [['apiKey', 'API key']],
        url: 'https://elevenlabs.io/app/settings/api-keys',
      },
      deepgram: { fields: [['apiKey', 'API key']], url: 'https://console.deepgram.com/' },
      bhashini: {
        fields: [
          ['userId', 'ULCA user id'],
          ['apiKey', 'ULCA API key'],
        ],
        url: 'https://bhashini.gov.in/ulca',
      },
    };

  /** The provider's key boxes: as the API lists them (with what is saved), else the built-in list. */
  protected fieldsOf(p: AiProviderStatus): AiProviderKeyField[] {
    if (p.fields?.length) return p.fields;
    return (ArAiProviders.KEY_FIELDS[p.key]?.fields ?? [['apiKey', 'API key']]).map(
      ([field, label]) => ({
        field,
        label,
        saved: false,
      }),
    );
  }

  protected keyUrl(p: AiProviderStatus): string | null {
    return p.keyUrl ?? ArAiProviders.KEY_FIELDS[p.key]?.url ?? null;
  }

  /** "Key needed": scrolls to the provider's boxes below and puts the cursor in the first one. */
  protected goToKeys(p: AiProviderStatus): void {
    const form = document.getElementById('keys-' + p.key);
    form?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    form?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
  }

  /** Typed key values per provider, until saved. */
  private readonly drafts = signal<Record<string, Record<string, string>>>({});

  protected draft(provider: string, field: string, value: string): void {
    this.drafts.update((d) => ({ ...d, [provider]: { ...(d[provider] ?? {}), [field]: value } }));
  }

  protected hasDraft(provider: string): boolean {
    return Object.values(this.drafts()[provider] ?? {}).some((v) => v.trim().length > 0);
  }

  protected hasSaved(p: AiProviderStatus): boolean {
    return this.fieldsOf(p).some((f) => f.saved);
  }

  /** Where the provider's key comes from: saved on this page, the server's own setting, or nowhere. */
  protected keyState(p: AiProviderStatus): string {
    const fields = this.fieldsOf(p);
    if (fields.length && fields.every((f) => f.saved)) return 'Saved here';
    if (p.configured) return 'From server setting';
    if (fields.some((f) => f.saved)) return 'Incomplete';
    return 'Not set';
  }

  protected async saveKeys(p: AiProviderStatus, event: Event): Promise<void> {
    event.preventDefault();
    const values = this.drafts()[p.key] ?? {};
    this.busy.set(true);
    try {
      this.show(await firstValueFrom(this.api.setKeys(p.key, values)));
      this.drafts.update((d) => ({ ...d, [p.key]: {} }));
      (event.target as HTMLFormElement | null)?.reset();
      this.toasts.success(`${p.name} key saved.`, 'Saved');
    } catch {
      this.toasts.error(`The ${p.name} key could not be saved.`, 'Not saved');
    } finally {
      this.busy.set(false);
    }
  }

  protected async clearKeys(p: AiProviderStatus): Promise<void> {
    this.busy.set(true);
    try {
      const fields = this.fieldsOf(p)
        .filter((f) => f.saved)
        .map((f) => f.field);
      this.show(await firstValueFrom(this.api.setKeys(p.key, {}, fields)));
      this.toasts.success(
        `${p.name}: saved key removed; the server setting applies again.`,
        'Removed',
      );
    } catch {
      this.toasts.error(`The ${p.name} key could not be removed.`, 'Not removed');
    } finally {
      this.busy.set(false);
    }
  }

  protected async saveRates(): Promise<void> {
    const s = this.settings();
    if (this.busy() || !s) return;
    const paise = {} as VoiceCostRates;
    for (const f of RATE_FIELDS) {
      const rate = this.rates()[f.key];
      if (rate == null || !Number.isFinite(rate) || rate < 0 || rate > 1_000_000) {
        this.ratesError.set(`Enter a rate between ₹0 and ₹10,00,000 for ${f.label.toLowerCase()}.`);
        return;
      }
      paise[f.key] = Math.round(rate * 100);
    }
    this.busy.set(true);
    this.ratesSaved.set(false);
    this.ratesError.set('');
    try {
      this.show(await firstValueFrom(this.api.update(null, s.voiceEngineFallback, paise)));
      this.ratesSaved.set(true);
      this.toasts.success('Call cost rates saved.', 'Saved');
    } catch {
      const msg = 'The rates could not be saved.';
      this.ratesError.set(msg);
      this.toasts.error(msg, 'Not saved');
    } finally {
      this.busy.set(false);
    }
  }

  protected async save(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.saved.set(false);
    this.error.set('');
    try {
      this.show(await firstValueFrom(this.api.update(this.choice(), this.fallback())));
      this.saved.set(true);
      this.toasts.success('Analysis model settings saved.', 'Saved');
    } catch {
      const msg = 'The choice could not be saved.';
      this.error.set(msg);
      this.toasts.error(msg, 'Not saved');
    } finally {
      this.busy.set(false);
    }
  }
}
