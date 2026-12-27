// "Remind me": a calendar file for the end of a parked item's wait. It is made on the device, so it needs no
// account and no server. It never names the item: reminders show on lock screens and calendars get shared.
import { tr } from './i18n';
import type { Parked } from './types';

/** When to remind: the end of the wait, or 8:00 if that falls between 22:00 and 8:00. */
export function reminderTime(endsAt: number): number {
  const d = new Date(endsAt);
  const h = d.getHours();
  if (h >= 8 && h < 22) return endsAt;
  if (h >= 22) d.setDate(d.getDate() + 1);
  return d.setHours(8, 0, 0, 0);
}

const stamp = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, '');

/** The .ics text. `link` opens the app. The id stays the same after "Wait longer", so a calendar can replace the old one. */
export function reminderFile(k: Parked, link: string, now: number): string {
  const start = reminderTime(k.endsAt);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Pocket Sense//Reminder//EN',
    'BEGIN:VEVENT',
    `UID:${k.id}@pocket-sense`,
    `SEQUENCE:${Math.max(0, Math.round((k.endsAt - k.createdAt) / 60000))}`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(start + 10 * 60000)}`,
    `SUMMARY:${tr('Pocket Sense: ready to decide', 'Pocket Sense: saatnya memutuskan')}`,
    `URL:${link}`,
    // Not every calendar shows URL, so the link is in the notes too.
    `DESCRIPTION:${link}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${tr('Ready to decide', 'Saatnya memutuskan')}`,
    'TRIGGER:PT0S',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

/** Hands the file to the phone or computer, which offers to add it to a calendar. */
export function saveReminder(k: Parked, now: number) {
  const link = window.location.origin + import.meta.env.BASE_URL;
  const url = URL.createObjectURL(new Blob([reminderFile(k, link, now)], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'pocket-sense.ics';
  document.body.append(a);
  a.click();
  a.remove();
  // Some browsers read the file after the click returns.
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
