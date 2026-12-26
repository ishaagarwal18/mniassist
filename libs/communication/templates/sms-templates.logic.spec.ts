import { countDltVariables } from './sms-templates.logic';

describe('countDltVariables', () => {
  it('counts each {#var#} placeholder', () => {
    expect(countDltVariables('Dear {#var#}, order {#var#} is ready.')).toBe(2);
  });

  it('ignores case and finds none in plain text', () => {
    expect(countDltVariables('Hi {#VAR#}')).toBe(1);
    expect(countDltVariables('No variables here')).toBe(0);
  });
});
