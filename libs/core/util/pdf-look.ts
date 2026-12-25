import { PrintTemplate } from '@autoreach/api/business/models';

const KEY = 'ar.pdfLook';

/** What the last PDF look picked is: kept in this browser and used for orders, quotations and invoices until it is changed. */
export function rememberedLook(): PrintTemplate | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return null;
    const n = Number(raw);
    return Object.values(PrintTemplate).includes(n) ? (n as PrintTemplate) : null;
  } catch {
    return null;
  }
}

/** Keeps a picked look as the default for the next ones; null goes back to the workspace's own choice. */
export function rememberLook(look: PrintTemplate | null): void {
  try {
    if (look === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, String(look));
  } catch {
    // Storage blocked: the pick still applies to this download.
  }
}

/** One line for a toast from what sending a sales order to its customer came to. */
export function describeOrderSend(r: {
  sentOnWhatsApp?: boolean;
  whatsAppNote?: string | null;
  sentByEmail?: boolean;
  emailNote?: string | null;
}): { ok: boolean; text: string } {
  const notes = [r.whatsAppNote, r.emailNote].filter((n): n is string => !!n);
  return { ok: !!r.sentOnWhatsApp || !!r.sentByEmail, text: notes.join(' ') };
}
