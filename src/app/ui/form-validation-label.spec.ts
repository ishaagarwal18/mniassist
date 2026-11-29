import { problemWith } from './form-validation';

function input(html: string): HTMLInputElement {
  const host = document.createElement('div');
  host.innerHTML = html;
  document.body.appendChild(host);
  return host.querySelector('input')!;
}

describe('a field problem names the field', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('skips the required marker span and the trailing *', () => {
    const el = input(
      '<label for="pn">Part number <span class="required">*</span></label><input id="pn" required />',
    );
    const msg = problemWith(el) ?? '';
    expect(msg).toContain('Part number');
    expect(msg).not.toMatch(/^\*/);
    expect(msg).not.toContain('* ');
  });

  it('still prefers the label span when there is one', () => {
    const el = input(
      '<label><span class="ar-field__label">Email</span> <span class="required">*</span><input required /></label>',
    );
    expect(problemWith(el)).toContain('Email');
  });
});
