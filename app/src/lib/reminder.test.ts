import { afterEach, describe, expect, it } from 'vitest';
import { setLang } from './i18n';
import { reminderFile, reminderTime } from './reminder';

const at = (day: number, h: number, m = 0) => new Date(2026, 9, day, h, m).getTime();
const item = { id: 'k1', name: 'earbuds', price: 189000, createdAt: at(1, 14), endsAt: at(2, 14), outcome: 'pending' as const, why: 'everyone in class has them' };

afterEach(() => setLang('en'));

describe('calendar reminder', () => {
  it('fires when the wait ends, but never at night', () => {
    expect(reminderTime(at(2, 14))).toBe(at(2, 14));
    expect(reminderTime(at(2, 21, 59))).toBe(at(2, 21, 59));
    expect(reminderTime(at(2, 22))).toBe(at(3, 8));
    expect(reminderTime(at(2, 2, 30))).toBe(at(2, 8));
    expect(reminderTime(at(2, 8))).toBe(at(2, 8));
  });
  it('never names the item, its price or the note, because it can show on a lock screen', () => {
    for (const lang of ['en', 'id'] as const) {
      setLang(lang);
      expect(reminderFile(item, 'https://example.com/app/', item.createdAt)).not.toMatch(/earbuds|189|everyone/i);
    }
  });
  it('is a calendar file with an alarm at the start and a link back', () => {
    const file = reminderFile(item, 'https://example.com/app/', item.createdAt);
    const start = new Date(item.endsAt).toISOString().replace(/[-:]|\.\d{3}/g, '');
    expect(file).toContain(`\r\nDTSTART:${start}\r\n`);
    expect(file).toContain('\r\nTRIGGER:PT0S\r\n');
    expect(file).toContain('\r\nURL:https://example.com/app/\r\n');
    expect(file.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
    expect(file.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75)).toBe(true);
  });
  it('keeps its id and raises its version when the wait is extended, so calendars can replace it', () => {
    const seq = (f: string) => Number(f.match(/SEQUENCE:(\d+)/)![1]);
    const uid = (f: string) => f.match(/UID:(.+)\r/)![1];
    const a = reminderFile(item, 'https://e.com/', item.createdAt), b = reminderFile({ ...item, endsAt: at(3, 14) }, 'https://e.com/', item.createdAt);
    expect(uid(a)).toBe(uid(b));
    expect(seq(b)).toBeGreaterThan(seq(a));
  });
});
