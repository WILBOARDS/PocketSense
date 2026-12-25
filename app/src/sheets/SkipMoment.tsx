import { useEffect, useRef, useState } from 'react';
import { GoalPhoto } from '../components/GoalPhoto';
import { goalStats } from '../lib/derive';
import { capitalize, money0 } from '../lib/format';
import { tr } from '../lib/i18n';
import { useData } from '../lib/store';
import { useUi } from '../ui';

/**
 * What follows "Skip it": the item cools from red to grey, then the user chooses whether its price goes to the goal.
 * It asks because skipping only means the money wasn't spent, not that it was set aside.
 */
export function SkipMoment({ parkedId, onClose }: { parkedId: string; onClose: () => void }) {
  const { data, actions } = useData();
  const { now } = useUi();
  const [moved, setMoved] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => { sheet.current?.focus(); }, []);

  const k = data.parking.find(x => x.id === parkedId);
  if (!k) return null;
  const g = goalStats(data, now);
  const price = money0(k.price);

  const move = () => {
    if (moved) return;
    actions.addContrib(`Skipped: ${capitalize(k.name)}`, k.price);
    setMoved(true);
    // The button that had focus is about to go.
    sheet.current?.focus();
  };

  return (
    <div className="overlay" style={{ zIndex: 30 }}>
      <div className="backdrop" onClick={onClose} />
      <div ref={sheet} tabIndex={-1} className={'sheet moment' + (moved ? ' moved' : '')} role="dialog" aria-modal="true" aria-label={tr('Skipped', 'Dilewati')}>
        <div className="cooling">
          <div className="t13 w6">{tr('You let it go', 'Kamu melepasnya')}</div>
          <div style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.1, overflowWrap: 'anywhere' }}>{capitalize(k.name)}</div>
          <div className="moment-price">{price}</div>
        </div>
        {g.goal ? <>
          <div className="moment-goal">
            <GoalPhoto pct={g.pct} placeholder={tr('Goal photo', 'Foto target')} style={{ width: 96, height: 96 }} />
            <div className="stack" style={{ gap: 6, minWidth: 0 }}>
              <div className="t20 w8" style={{ overflowWrap: 'anywhere' }}>{g.goal.name}</div>
              <div className="t14">{tr(`${money0(g.saved)} of ${money0(g.goal.target)}`, `${money0(g.saved)} dari ${money0(g.goal.target)}`)}</div>
              <div className="bar"><span style={{ width: `${Math.min(100, g.pct)}%` }} /></div>
            </div>
          </div>
          <div style={{ padding: '0 20px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div role="status" className="t16 w6 pretty" style={{ lineHeight: 1.4 }}>
              {moved ? tr(`${price} closer to ${g.goal.name}.`, `${price} lebih dekat ke ${g.goal.name}.`)
                : tr(`Move ${price} to ${g.goal.name}? Say yes only if you're really setting it aside.`, `Pindahkan ${price} ke ${g.goal.name}? Pilih ya hanya kalau uangnya benar-benar kamu sisihkan.`)}
            </div>
            {moved ? <button className="btn btn-primary btn-lg" onClick={onClose}>{tr('Done', 'Selesai')}</button> : <>
              <button className="btn btn-primary btn-lg" onClick={move}>{tr('Move it to my goal', 'Pindahkan ke targetku')}</button>
              <button className="btn btn-secondary btn-md" onClick={onClose}>{tr('Not this time', 'Tidak kali ini')}</button>
            </>}
          </div>
        </> : (
          <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div role="status" className="t16 w6">{tr(`${price} stays with you.`, `${price} tetap milikmu.`)}</div>
            <button className="btn btn-primary btn-lg" onClick={onClose}>{tr('Done', 'Selesai')}</button>
          </div>
        )}
      </div>
    </div>
  );
}
