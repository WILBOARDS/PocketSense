import { PARK_CATS } from '../lib/constants';
import { relDate } from '../lib/dates';
import { capitalize, money } from '../lib/format';
import { tr } from '../lib/i18n';
import { useData } from '../lib/store';
import type { Parked } from '../lib/types';
import { useUi } from '../ui';

/** Skip it / Wait longer / Buy it for a parked item whose wait is over. */
export function useDecide() {
  const { actions } = useData();
  const { openLog, openSkipped, toast } = useUi();
  return {
    skip: (k: Parked) => {
      actions.decideParked(k.id, 'skipped');
      openSkipped(k.id);
    },
    wait: (k: Parked) => {
      actions.extendParked(k.id, 1440);
      toast(tr('Parked for another 24 hours.', 'Diparkir 24 jam lagi.'));
    },
    buy: (k: Parked) => {
      actions.decideParked(k.id, 'bought');
      openLog({ amt: k.price, name: capitalize(k.name), cat: PARK_CATS.find(c => c.id === k.cat)?.buyCat });
    },
  };
}

/**
 * "Wait's over · Still want the earbuds?" with the three choices.
 * Dark, not red: red means an item is still hot, and this one has cooled off.
 * block: the phone's full-width block. bar: one row (half screen). panel: the desktop side panel.
 */
export function ReadyBanner({ k, variant = 'block', showSrc = true, onDone }: {
  k: Parked; variant?: 'block' | 'bar' | 'panel'; showSrc?: boolean; onDone?: () => void;
}) {
  const decide = useDecide();
  const { now } = useUi();
  const d = {
    skip: (x: Parked) => { decide.skip(x); onDone?.(); },
    wait: (x: Parked) => { decide.wait(x); onDone?.(); },
    buy: (x: Parked) => { onDone?.(); decide.buy(x); },
  };
  const label = [tr("Wait's over", 'Waktu tunggu selesai'), money(k.price), showSrc ? k.src : ''].filter(Boolean).join(' · ');
  const question = tr(`Still want the ${k.name}?`, `Masih mau ${k.name}?`);
  const note = k.why && (
    <div className="t14 pretty" style={{ lineHeight: 1.4, overflowWrap: 'anywhere' }}>
      {tr(`${relDate(k.createdAt, now)}, you wrote:`, `${relDate(k.createdAt, now)}, kamu menulis:`)} <span className="w6">“{k.why}”</span>
    </div>
  );
  const buttons = (
    <div className={`ready-actions is-${variant}`}>
      <button className="on-red solid w6" onClick={() => d.skip(k)}>{tr('Skip it', 'Lewati')}</button>
      <button className="on-red" onClick={() => d.wait(k)}>{tr('Wait longer', 'Tunggu lagi')}</button>
      <button className="on-red" onClick={() => d.buy(k)}>{tr('Buy it', 'Beli')}</button>
    </div>
  );
  if (variant === 'bar') {
    return (
      <div className="red-block cooled ready-bar">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
          <span className="t12 w6">{label}</span>
          <span className="t18 w8" style={{ overflowWrap: 'anywhere' }}>{question}</span>
          {note}
        </div>
        {buttons}
      </div>
    );
  }
  return (
    <div className={variant === 'panel' ? 'red-block cooled ready-panel' : 'red-block cooled'} style={variant === 'block' ? { borderBottom: '2px solid var(--color-bg)' } : undefined}>
      <div className={variant === 'panel' ? 't12 w6' : 't13 w6'}>{label}</div>
      <div style={{ fontSize: variant === 'panel' ? 20 : 24, fontWeight: 800, lineHeight: 1.15, overflowWrap: 'anywhere' }}>{question}</div>
      {note}
      {buttons}
    </div>
  );
}
