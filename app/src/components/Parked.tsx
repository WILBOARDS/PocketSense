// What a parked item looks like over its life: hot while it waits, then cooled off on the shelf.
import type { CSSProperties } from 'react';
import { parkCatLabel } from '../lib/constants';
import { relDate, timeLeft } from '../lib/dates';
import { heatOf } from '../lib/derive';
import { capitalize, money } from '../lib/format';
import { tr } from '../lib/i18n';
import type { Parked } from '../lib/types';

/** Sets --heat (0–100%) for the .heat-wash and .heat-bar styles. */
export const heatStyle = (k: Parked, now: number) => ({ '--heat': `${Math.round(heatOf(k, now) * 100)}%` }) as CSSProperties;

/** A waiting item. The red drains out of it as the wait passes. `share` is its price as a share of the week. */
export function WaitingRow({ k, now, share }: { k: Parked; now: number; share: number }) {
  return (
    <div className={'heat-wash' + (now - k.createdAt < 5000 ? ' just-parked' : '')} style={heatStyle(k, now)}>
      <div className="row" style={{ padding: '14px 20px' }}>
        <div className="row-main" style={{ gap: 6 }}>
          <span className="row-title">{capitalize(k.name)}</span>
          <span className="row-meta">
            {[money(k.price), tr(`${share}% of your week`, `${share}% dari jatah minggu`), k.src].filter(Boolean).join(' · ')}
          </span>
          {(k.cat || k.promo) && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {k.cat && <span className="tag-box" style={{ borderColor: 'var(--color-text)' }}>{parkCatLabel(k.cat)}</span>}
              {k.promo && <span className="tag-box tag-promo">Promo</span>}
            </div>
          )}
          {k.why && <span className="row-meta">{tr('Your note opens when the wait ends.', 'Catatanmu terbuka saat waktu tunggu selesai.')}</span>}
        </div>
        <span className="t14 w6" style={{ whiteSpace: 'nowrap' }}>{timeLeft(k.endsAt - now)}</span>
      </div>
      <div className="heat-bar" aria-hidden="true" />
    </div>
  );
}

/** Everything the user skipped, with the reason they wanted it at the time. No prices, so it's safe to show someone. */
export function CooledShelf({ items, now, pad = 20 }: { items: Parked[]; now: number; pad?: number }) {
  if (!items.length) return null;
  return (
    <section aria-label={tr('Cooled off', 'Sudah reda')}>
      <div className="section-title" style={{ paddingLeft: pad, paddingRight: pad }}>{tr('Cooled off', 'Sudah reda')}</div>
      <div className="t14 muted" style={{ padding: `0 ${pad}px 12px` }}>{tr('Things you wanted once, and let go.', 'Barang yang pernah kamu mau, lalu kamu lepas.')}</div>
      <ul className="hscroll shelf" tabIndex={0} aria-label={tr('Skipped items', 'Barang yang dilewati')} style={{ padding: `0 ${pad}px 20px` }}>
        {items.map(k => (
          <li key={k.id} className="shelf-item">
            <span className="t16 w8" style={{ overflowWrap: 'anywhere' }}>{capitalize(k.name)}</span>
            {k.why && <span className="t14 pretty" style={{ lineHeight: 1.4, overflowWrap: 'anywhere' }}>“{k.why}”</span>}
            <span className="grow" />
            {k.decidedAt && <span className="t12 muted">{relDate(k.decidedAt, now)}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
