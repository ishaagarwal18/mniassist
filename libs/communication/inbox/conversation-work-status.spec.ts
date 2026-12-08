import { toConversation } from '@autoreach/core/api/mapping';
import { workChipFor } from './conversation-work-status';

describe('conversation status and priority', () => {
  it('maps the API numbers to names', () => {
    const c = toConversation({ id: 'c1', status: 1, priority: 3 } as never);
    expect(c.status).toBe('pending');
    expect(c.priority).toBe('urgent');
  });

  it('defaults an older API to open / normal', () => {
    const c = toConversation({ id: 'c1' } as never);
    expect(c.status).toBe('open');
    expect(c.priority).toBe('normal');
  });

  it('shows a list chip only when it is worth the space', () => {
    expect(workChipFor({ status: 'open', priority: 'normal' })).toBeNull();
    expect(workChipFor({ priority: 'urgent' })?.tone).toBe('bad');
    expect(workChipFor({ priority: 'high' })?.label).toBe('High priority');
    expect(workChipFor({ status: 'pending', priority: 'low' })?.label).toBe('Waiting on customer');
  });
});
