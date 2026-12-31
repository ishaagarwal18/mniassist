import { ScreenTranslator } from './screen-translator';

const HINDI = new Map<string, string>([
  ['Save changes', 'बदलाव सहेजें'],
  ['Showing {0} of {1}', '{1} में से {0} दिखा रहे हैं'],
  ['Search contacts', 'संपर्क खोजें'],
  ['Help: about {0}', 'सहायता: {0} के बारे में'],
  ['Enquiries', 'पूछताछ'],
]);
const MARATHI = new Map<string, string>([['Save changes', 'बदल जतन करा']]);

/** MutationObserver callbacks run as microtasks. */
const settle = () => new Promise((r) => setTimeout(r));

describe('screen translator', () => {
  let root: HTMLElement;
  let translator: ScreenTranslator;

  beforeEach(() => {
    root = document.createElement('div');
    document.body.appendChild(root);
    translator = new ScreenTranslator(root);
  });

  afterEach(() => {
    translator.stop();
    root.remove();
  });

  it('translates exact text and keeps the spaces around it', () => {
    root.innerHTML = '<button> Save changes </button><p>Something new</p>';
    translator.use(HINDI);
    expect(root.querySelector('button')!.textContent).toBe(' बदलाव सहेजें ');
    expect(root.querySelector('p')!.textContent).toBe('Something new');
  });

  it('keeps observing newly rendered content when the same dictionary is reused', async () => {
    translator.use(HINDI);
    translator.use(new Map(HINDI));
    const button = document.createElement('button');
    button.textContent = 'Save changes';
    root.appendChild(button);
    await settle();
    expect(button.textContent).toBe('बदलाव सहेजें');
    translator.stop();
    expect(button.textContent).toBe('Save changes');
  });

  it('fills values into a pattern, in the translation’s own order', () => {
    root.innerHTML = '<span>Showing 5 of 20</span>';
    translator.use(HINDI);
    expect(root.textContent).toBe('20 में से 5 दिखा रहे हैं');
  });

  it('uses the most specific pattern when several fit, whatever order they are listed in', () => {
    const dict = new Map<string, string>([
      // The broad one is listed first on purpose: it used to win and half-translate the sentence.
      ['{0} invoice{1}', '{0} इनवॉइस{1}'],
      ['{0} invoices are past the due date', '{0} इनवॉइस की देय तिथि निकल चुकी है'],
      ['{0} unread', '{0} अपठित'],
      ['{0} · {1} unread', '{0} · {1} अपठित (विवरण)'],
    ]);
    root.innerHTML =
      '<p>2 invoices are past the due date</p><p>Ajay · 3 unread</p><p>5 unread</p><p>7 invoices</p>';
    translator.use(dict);
    const lines = [...root.querySelectorAll('p')].map((p) => p.textContent);
    expect(lines).toEqual([
      '2 इनवॉइस की देय तिथि निकल चुकी है',
      'Ajay · 3 अपठित (विवरण)',
      '5 अपठित',
      '7 इनवॉइसs',
    ]);
  });

  it('finds patterns that start with a symbol or bracket stuck to a value', () => {
    const dict = new Map<string, string>([
      ['({0} used)', '({0} उपयोग हुआ)'],
      ['₹{0} left', '₹{0} बाकी'],
      ['Showing {0} of {1}', '{1} में से {0}'],
    ]);
    root.innerHTML = '<p>(0% used)</p><p>₹50 left</p><p>Showing 5 of 20</p>';
    translator.use(dict);
    expect([...root.querySelectorAll('p')].map((p) => p.textContent)).toEqual([
      '(0% उपयोग हुआ)',
      '₹50 बाकी',
      '20 में से 5',
    ]);
  });

  it('switches language and back to English from the English it kept', () => {
    root.innerHTML = '<button>Save changes</button>';
    translator.use(HINDI);
    translator.use(MARATHI);
    expect(root.textContent).toBe('बदल जतन करा');
    translator.stop();
    expect(root.textContent).toBe('Save changes');
  });

  it('translates what renders later, and text the app changes afterwards', async () => {
    translator.use(HINDI);
    const span = document.createElement('span');
    span.textContent = 'Showing 1 of 2';
    root.appendChild(span);
    await settle();
    expect(span.textContent).toBe('2 में से 1 दिखा रहे हैं');

    // The app (Angular) writes new English into the same node.
    span.firstChild!.nodeValue = 'Showing 3 of 4';
    await settle();
    expect(span.textContent).toBe('4 में से 3 दिखा रहे हैं');
  });

  it('leaves anything marked translate="no" alone', () => {
    root.innerHTML = '<div translate="no"><b>Save changes</b></div>';
    translator.use(HINDI);
    expect(root.textContent).toBe('Save changes');
  });

  it('translates placeholders and titles', () => {
    root.innerHTML = '<input placeholder="Search contacts" title="Save changes" />';
    translator.use(HINDI);
    const input = root.querySelector('input')!;
    expect(input.placeholder).toBe('संपर्क खोजें');
    expect(input.title).toBe('बदलाव सहेजें');
    translator.stop();
    expect(input.placeholder).toBe('Search contacts');
  });

  it('translates the grid column names shown on phone-width rows', () => {
    root.innerHTML = '<table><tr><td data-cell="Search contacts"></td></tr></table>';
    translator.use(HINDI);
    const cell = root.querySelector('td')!;
    expect(cell.getAttribute('data-cell')).toBe('संपर्क खोजें');
    translator.stop();
    expect(cell.getAttribute('data-cell')).toBe('Search contacts');
  });

  it('translates a value inside a sentence when the dictionary has it', () => {
    root.innerHTML = '<p>Help: about Enquiries</p><p>Help: about Acme Ltd</p>';
    translator.use(HINDI);
    const [known, unknown] = Array.from(root.querySelectorAll('p'));
    expect(known.textContent).toBe('सहायता: पूछताछ के बारे में');
    expect(unknown.textContent).toBe('सहायता: Acme Ltd के बारे में');
  });
});
