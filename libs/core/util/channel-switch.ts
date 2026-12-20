import { ChannelKind } from '@autoreach/api/channels/channel-kind.enum';

/** The name of the host switch each channel runs on (see `WorkspaceFeatures` on the API). */
export function switchOfChannel(kind: ChannelKind): string {
  switch (kind) {
    case ChannelKind.WhatsApp:
      return 'WhatsApp';
    case ChannelKind.Instagram:
      return 'Instagram';
    case ChannelKind.Messenger:
      return 'Messenger';
    case ChannelKind.Sms:
      return 'Sms';
    case ChannelKind.Email:
      return 'Email';
    case ChannelKind.Voice:
      return 'Voice';
  }
}
