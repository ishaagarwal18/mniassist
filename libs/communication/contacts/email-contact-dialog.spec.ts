import { textToEmailHtml } from './email-contact-dialog';

describe('email a contact', () => {
  it('turns typed paragraphs into HTML and escapes markup', () => {
    expect(textToEmailHtml('Hello Asha,\n\nThe <quote> is ready.\nThanks')).toBe(
      '<p>Hello Asha,</p>\n<p>The &lt;quote&gt; is ready.<br>Thanks</p>',
    );
  });

  it('trims the edges', () => {
    expect(textToEmailHtml('  \n Hi \n\n')).toBe('<p>Hi</p>');
  });
});
