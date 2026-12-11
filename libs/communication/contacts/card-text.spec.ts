import { describe, expect, it } from 'vitest';
import { parseCardText } from './card-text';

const CARD = `
RAJESH KUMAR
Sales Manager
Deccan Motion Controls Pvt. Ltd.
Plot 22, MIDC Chakan, Pune - 410501, Maharashtra
M: +91 98230 12345   Tel: 020 2712 3456
rajesh.kumar@deccanmotion.in
www.deccanmotion.in
`;

describe('parseCardText', () => {
  it('reads the fields of a typical card', () => {
    const f = parseCardText(CARD);
    expect(f.name).toBe('Rajesh Kumar');
    expect(f.designation).toBe('Sales Manager');
    expect(f.company).toBe('Deccan Motion Controls Pvt. Ltd');
    expect(f.email).toBe('rajesh.kumar@deccanmotion.in');
    expect(f.website).toBe('www.deccanmotion.in');
    expect(f.state).toBe('Maharashtra');
    expect(f.city).toBe('Pune');
  });

  it('puts the mobile first, with the country code, and keeps the landline after it', () => {
    const f = parseCardText(CARD);
    expect(f.phones[0]).toBe('919823012345');
    expect(f.phones).toContain('2027123456');
  });

  it('does not take the pin code for a phone number', () => {
    const f = parseCardText('Pune - 410501\nAmit Shah');
    expect(f.phones).toEqual([]);
  });

  it('takes a 0-prefixed or +91 mobile alike', () => {
    expect(parseCardText('09823012345').phones).toEqual(['919823012345']);
    expect(parseCardText('+91-98230-12345').phones).toEqual(['919823012345']);
  });

  it('leaves a field empty rather than guessing', () => {
    const f = parseCardText('xx\n12\n');
    expect(f).toEqual({
      phones: [],
      name: '',
      designation: '',
      company: '',
      email: '',
      website: '',
      city: '',
      state: '',
    });
  });

  it('reads a Hindi name and keeps it', () => {
    const f = parseCardText('राजेश कुमार\nप्रबंधक\n9823012345');
    expect(f.name).toBe('राजेश कुमार');
    expect(f.phones).toEqual(['919823012345']);
  });

  it('does not take an email address for a website', () => {
    const f = parseCardText('info@acme.in');
    expect(f.email).toBe('info@acme.in');
    expect(f.website).toBe('');
  });

  it('copes with empty text', () => {
    expect(parseCardText('').phones).toEqual([]);
  });

  describe('on what the engine really returned for a phone photo', () => {
    // A tilted, unevenly lit photo: the line read slipped on the email, and the sparse read split the address over lines.
    const LINES = `DECCAN MOTION CONTROLS PVT. LTD.
Drives | Motors | PLC Automation
Rajesh Kumar
Sales Manager
M: +91 98230 12345
T: 020 2712 3456
E rajesh kumar@deccanmotion-in
W: www.deccanmotion.in
Plot 22, MIDC Chakan, Pune - 410501, Maharashtra
`;
    const SPARSE = `DECCAN MO

TION CONTROLS PVT. LTD.

Rajesh Kumar

Sales Manager

M: +91 98230 12345

El rajesh.kumar@decca

nmotion.in

WwW: www.decca

nmotion.in

Plot 22, MIDC Chak

an, Pune - 410501, Maharashtra
`;

    it('mends the address the line read got wrong, from the sparse read', () => {
      const f = parseCardText(LINES, [SPARSE]);
      expect(f.email).toBe('rajesh.kumar@deccanmotion.in');
      expect(f.website).toBe('www.deccanmotion.in');
    });

    it('mends a last dot read as a dash even with no second read', () => {
      expect(parseCardText('E rajesh@deccanmotion-in').email).toBe('rajesh@deccanmotion.in');
    });

    it('does not run an email into the number or the website on the next line', () => {
      const f = parseCardText('+91 99876 54321\npriya@sunenergy.co.in\nwww.sunenergy.co.in');
      expect(f.email).toBe('priya@sunenergy.co.in');
      expect(f.website).toBe('www.sunenergy.co.in');
      expect(f.phones).toEqual(['919987654321']);
    });

    it('does not fill a name, title or company from lines the engine was unsure of', () => {
      const junk =
        'Dwi | Motors | PLC Automation 15 ELA IT EAGER,\nL ovemsoiads ines\nSales Manager Sia Lat ci';
      const f = parseCardText(junk, [], '');
      expect(f.name).toBe('');
      expect(f.designation).toBe('');
      expect(f.company).toBe('');
    });
  });
});
