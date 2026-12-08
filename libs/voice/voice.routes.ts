import { Routes } from '@angular/router';

/** Routes of the Voice module (voice): the screens it owns inside the app shell. Order is the original order. Map: docs/architecture/modules.md in autoreach-api. */
export const voiceRoutes: Routes = [
  {
    path: 'calls',
    title: 'Calls · MNI Assist',
    loadComponent: () => import('./calls/calls').then((m) => m.ArCalls),
  },
  {
    path: 'calls/whatsapp',
    title: 'WhatsApp calls · MNI Assist',
    loadComponent: () => import('./calls/whatsapp-calls').then((m) => m.ArWhatsAppCalls),
  },
  {
    path: 'calls/whatsapp/conversations',
    title: 'WhatsApp Voice Conversations · MNI Assist',
    loadComponent: () =>
      import('./calls/voice-conversations-page').then((m) => m.ArVoiceConversationsPage),
  },
  {
    path: 'calls/whatsapp/ivr',
    title: 'WhatsApp Call Menu (IVR) · MNI Assist',
    loadComponent: () => import('./calls/whatsapp-ivr-page').then((m) => m.ArWhatsAppIvrPage),
  },
  {
    path: 'calls/ai-agents',
    title: 'AI voice agents · MNI Assist',
    loadComponent: () => import('./calls/voice-agents').then((m) => m.ArVoiceAgents),
  },
  {
    path: 'calls/ai-agents/new',
    title: 'New AI Voice Agent · MNI Assist',
    loadComponent: () => import('./calls/new-voice-agent-page').then((m) => m.ArNewVoiceAgentPage),
  },
  {
    path: 'calls/ai-agents/:id',
    title: 'Edit AI Voice Agent · MNI Assist',
    loadComponent: () =>
      import('./calls/voice-agent-editor-page').then((m) => m.ArVoiceAgentEditorPage),
  },
  {
    path: 'channels/voice-ivr',
    title: 'Voice / IVR · MNI Assist',
    loadComponent: () => import('./calls/voice-ivr').then((m) => m.ArVoiceIvr),
  },
  {
    path: 'channels/voice-ivr/prompts/new',
    title: 'New IVR Prompt · MNI Assist',
    loadComponent: () => import('./calls/ivr-prompt-page').then((m) => m.ArIvrPromptPage),
  },
  {
    path: 'channels/voice-ivr/prompts/:id',
    title: 'Edit IVR Prompt · MNI Assist',
    loadComponent: () => import('./calls/ivr-prompt-page').then((m) => m.ArIvrPromptPage),
  },
  {
    path: 'calls/ai-impact',
    title: 'AI impact report · MNI Assist',
    loadComponent: () => import('./calls/voice-impact').then((m) => m.ArVoiceImpact),
  },
  {
    path: 'calls/web-widget',
    title: 'Website call button · MNI Assist',
    loadComponent: () => import('./calls/voice-web-widgets').then((m) => m.ArVoiceWebWidgets),
  },
  {
    path: 'calls/ai-batches',
    title: 'AI call batches · MNI Assist',
    loadComponent: () => import('./calls/voice-call-batches').then((m) => m.ArVoiceCallBatches),
  },
  {
    path: 'calls/ai-batches/:id/edit',
    title: 'Edit AI Call Batch · MNI Assist',
    loadComponent: () => import('./calls/new-voice-batch-page').then((m) => m.ArNewVoiceBatchPage),
  },
  {
    path: 'calls/ai-batches/new',
    title: 'New AI Call Batch · MNI Assist',
    loadComponent: () => import('./calls/new-voice-batch-page').then((m) => m.ArNewVoiceBatchPage),
  },
];
