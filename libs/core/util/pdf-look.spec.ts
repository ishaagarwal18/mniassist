import { PrintTemplate } from '@autoreach/api/business/models';
import { describeOrderSend, rememberedLook, rememberLook } from './pdf-look';

describe('pdf look memory', () => {
  beforeEach(() => localStorage.clear());

  it('has no look until one is picked, then keeps it', () => {
    expect(rememberedLook()).toBeNull();
    rememberLook(PrintTemplate.Modern);
    expect(rememberedLook()).toBe(PrintTemplate.Modern);
  });

  it('goes back to the workspace choice when cleared or when the stored value is junk', () => {
    rememberLook(PrintTemplate.Compact);
    rememberLook(null);
    expect(rememberedLook()).toBeNull();
    localStorage.setItem('ar.pdfLook', '99');
    expect(rememberedLook()).toBeNull();
  });
});

describe('describeOrderSend', () => {
  it('is ok when either channel took it and joins the notes', () => {
    const r = describeOrderSend({
      sentOnWhatsApp: false,
      whatsAppNote: 'Not sent on WhatsApp: x.',
      sentByEmail: true,
      emailNote: 'Emailed a.pdf to 1 address.',
    });
    expect(r.ok).toBe(true);
    expect(r.text).toContain('Not sent on WhatsApp');
    expect(r.text).toContain('Emailed');
  });
  it('is not ok when neither did', () => {
    expect(describeOrderSend({ whatsAppNote: 'n' }).ok).toBe(false);
  });
});
