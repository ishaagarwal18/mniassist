import { labelProblem } from './conversation-labels';

describe('labelProblem', () => {
  const existing = [{ id: 'a', name: 'Hot lead' }];

  it('needs a name of at most 32 characters', () => {
    expect(labelProblem(' ', existing, null)).toMatch(/name/);
    expect(labelProblem('x'.repeat(33), existing, null)).toMatch(/32/);
  });

  it('refuses a name already used, ignoring case', () => {
    expect(labelProblem('hot LEAD', existing, null)).toMatch(/already/);
  });

  it('lets a label keep its own name while being edited', () => {
    expect(labelProblem('Hot lead', existing, 'a')).toBeNull();
  });
});
