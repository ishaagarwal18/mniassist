import { Injectable, inject, signal } from '@angular/core';
import { AuthService } from '@abp/ng.core';
import { Subject } from 'rxjs';
import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from '@microsoft/signalr';

import { environment } from '@env/environment';

export interface InboxEvent {
  /** `resync` is raised here, not by the server: the connection is back, so anything may have been missed. */
  readonly kind: 'conversationChanged' | 'messageAdded' | 'messageStatusChanged' | 'resync';
  readonly conversationId: string;
  readonly messageId?: string;
  readonly direction?: string;
  readonly status?: string;
}

/**
 * The browser half of the real-time inbox (M06-1).
 *
 * Connects to the `inbox` SignalR hub, joins the tenant group automatically and the
 * open conversation on request. Every server push is a "refetch this" signal — the
 * payload never carries a rendered message — so the consumer just reloads whatever
 * the event names.
 */
/** Seconds-apart retries at first, then every half minute for as long as the page is open. */
export function retryDelayMs(attempt: number): number {
  return [0, 2_000, 5_000, 10_000][attempt] ?? 30_000;
}

@Injectable({ providedIn: 'root' })
export class InboxRealtimeService {
  private readonly eventStream = new Subject<InboxEvent>();
  readonly events$ = this.eventStream.asObservable();
  private readonly auth = inject(AuthService);

  private connection?: HubConnection;
  private subscribedConversationId: string | null = null;
  private retryTimer?: ReturnType<typeof setTimeout>;
  private failedStarts = 0;

  /** The most recent event. A signal so a component `effect` can react to it. */
  readonly lastEvent = signal<InboxEvent | null>(null);
  /**
   * A WhatsApp call just started ringing in this workspace (the call's id). Kept apart from `lastEvent` so it doesn't reload the
   * inbox: the call bar asks the API whether it rings for this agent.
   */
  readonly callRinging = signal<{ callId: string } | null>(null);
  readonly connected = signal(false);

  async connect(): Promise<void> {
    if (this.connection || !this.auth.getAccessToken()) {
      return;
    }

    const base = environment.apis['AutoReach']?.url ?? environment.apis.default.url;

    this.connection = new HubConnectionBuilder()
      .withUrl(`${base}/signalr-hubs/inbox`, {
        accessTokenFactory: () => this.auth.getAccessToken(),
      })
      // The default gives up after about 40 seconds, which an API release or a sleeping laptop easily outlasts.
      .withAutomaticReconnect({
        nextRetryDelayInMilliseconds: (context) => retryDelayMs(context.previousRetryCount),
      })
      // Realtime is an enhancement (inbox works over REST); avoid noisy console.error on transient negotiate aborts.
      .configureLogging(LogLevel.None)
      .build();

    for (const kind of ['conversationChanged', 'messageAdded', 'messageStatusChanged'] as const) {
      this.connection.on(kind, (payload: Omit<InboxEvent, 'kind'>) => {
        const event = { kind, ...payload };
        this.lastEvent.set(event);
        this.eventStream.next(event);
      });
    }
    // A new object each time, so the same call ringing again (an IVR queue after the menu) still notifies.
    this.connection.on('callRinging', (payload: { callId: string }) =>
      this.callRinging.set({ callId: payload.callId }),
    );

    this.connection.onreconnecting(() => this.connected.set(false));
    this.connection.onreconnected(async () => {
      this.connected.set(true);
      await this.resubscribe();
    });
    // A close the client will not reconnect from by itself (the server ended it): start again.
    this.connection.onclose(() => {
      this.connected.set(false);
      this.retryStart();
    });

    await this.start();
  }

  private async start(): Promise<void> {
    if (this.connection?.state !== HubConnectionState.Disconnected) {
      return;
    }
    try {
      await this.connection.start();
    } catch {
      // The inbox still works over REST; realtime is an enhancement, not a dependency.
      this.connected.set(false);
      this.retryStart();
      return;
    }
    const missedSome = this.failedStarts > 0;
    this.failedStarts = 0;
    this.connected.set(true);
    if (missedSome) {
      await this.resubscribe();
    } else if (this.subscribedConversationId) {
      await this.invoke('SubscribeToConversation', this.subscribedConversationId);
    }
  }

  private retryStart(): void {
    clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(() => void this.start(), retryDelayMs(++this.failedStarts));
  }

  /** Joins the open conversation again, then asks the screens to fetch what arrived while disconnected. */
  private async resubscribe(): Promise<void> {
    if (this.subscribedConversationId) {
      await this.invoke('SubscribeToConversation', this.subscribedConversationId);
    }
    this.eventStream.next({ kind: 'resync', conversationId: '' });
  }

  async watchConversation(conversationId: string | null): Promise<void> {
    if (this.subscribedConversationId === conversationId) {
      return;
    }
    const previous = this.subscribedConversationId;
    this.subscribedConversationId = conversationId;

    if (this.connection?.state !== HubConnectionState.Connected) {
      return;
    }
    if (previous) {
      await this.invoke('UnsubscribeFromConversation', previous);
    }
    if (conversationId) {
      await this.invoke('SubscribeToConversation', conversationId);
    }
  }

  private async invoke(method: string, arg: string): Promise<void> {
    try {
      await this.connection?.invoke(method, arg);
    } catch {
      /* transient — reconnect handler re-subscribes */
    }
  }
}
