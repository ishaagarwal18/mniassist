import { TemplateCategory } from '../../../proxy/messaging/template-category.enum';
import { withoutAuthentication } from './template-pickable';

describe('templates a person may pick for a campaign or a reply', () => {
  const templates = [
    { name: 'order_update', category: TemplateCategory.Utility },
    { name: 'offer', category: TemplateCategory.Marketing },
    { name: 'login_code', category: TemplateCategory.Authentication },
    { name: 'no_category_yet' },
  ];

  it('leaves out the one-time-passcode templates, which a campaign or reply cannot fill', () => {
    expect(withoutAuthentication(templates).map((t) => t.name)).toEqual([
      'order_update',
      'offer',
      'no_category_yet',
    ]);
  });

  it('does not change the list it is given', () => {
    withoutAuthentication(templates);
    expect(templates.length).toBe(4);
  });

  it('copes with an empty list', () => {
    expect(withoutAuthentication([])).toEqual([]);
  });
});
