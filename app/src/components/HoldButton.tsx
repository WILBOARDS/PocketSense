import { useEffect, useRef, useState, type ReactNode } from 'react';
import { tr } from '../lib/i18n';

const HOLD_MS = 700;

/**
 * Press and hold to confirm: the hold is itself a small pause. A quick tap explains itself, and a second tap
 * confirms, so nobody needs to be able to hold. Keyboards, screen readers and reduced motion confirm at once.
 */
export function HoldButton({ children, onDone }: { children: ReactNode; onDone: () => void }) {
  const [holding, setHolding] = useState(false);
  const [armed, setArmed] = useState(false);
  const timer = useRef<number>(undefined);
  const fired = useRef(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => () => clearTimeout(timer.current), []);

  const stop = () => { clearTimeout(timer.current); setHolding(false); };
  const start = () => {
    fired.current = false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setHolding(true);
    timer.current = window.setTimeout(() => {
      fired.current = true;
      setHolding(false);
      setArmed(false);
      doneRef.current();
    }, HOLD_MS);
  };
  const click = (detail: number) => {
    // The click that follows a finished hold has already been acted on. Keyboard clicks (detail 0) never follow one.
    const handled = fired.current && detail !== 0;
    fired.current = false;
    if (handled) return;
    if (detail === 0 || armed || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setArmed(false);
      onDone();
    } else setArmed(true);
  };

  return (
    <div className="stack" style={{ gap: 8 }}>
      <button className={'btn btn-primary btn-lg hold' + (holding ? ' holding' : '')}
        onPointerDown={e => { if (e.button === 0) start(); }} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
        onContextMenu={e => e.preventDefault()} onClick={e => click(e.detail)}>
        <span>{children}</span>
      </button>
      <span role="status" className="t13 muted">{armed && tr('Hold it for a moment, or tap again.', 'Tahan sebentar, atau ketuk lagi.')}</span>
    </div>
  );
}
