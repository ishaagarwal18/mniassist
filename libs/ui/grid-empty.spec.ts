import { emptyListHtml, errorListHtml } from './grid';

describe('empty list message', () => {
  it('uses the page hint and escapes it', () => {
    const html = emptyListHtml('No quotations yet. Press <New>.');
    expect(html).toContain('No quotations yet. Press &lt;New&gt;.');
    expect(html).toContain('clear it to see everything');
  });

  it('falls back when a page gives no hint', () => {
    expect(emptyListHtml(null)).toContain('Nothing here yet.');
    expect(emptyListHtml('  ')).toContain('Nothing here yet.');
  });

  it('says a failed load failed, escapes it and offers Try again', () => {
    const html = errorListHtml('Couldn’t load <quotations>.');
    expect(html).toContain('Couldn’t load &lt;quotations&gt;.');
    expect(html).toContain('ar-grid-empty__retry');
    expect(html).not.toContain('clear it to see everything');
    expect(errorListHtml(null)).toContain('Couldn’t load this list.');
  });
});
