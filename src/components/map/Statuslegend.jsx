

import React, { useMemo } from 'react';
import { L_FONT, L_INK, L_LINE, L_PAPER, L_SHADOW } from '../../theme/light';

import { STATUS, STATUS_KEYS, statusTally } from '../../theme/status';


/**
 * What the colours mean, with how many plots are in each state — the
 * count is the part a developer actually wants, and it costs one pass
 * over the plots to have it.
 *
 * Only shown while the status view is on: with the master plan up the
 * colours aren't on screen, so a key to them is just clutter. States
 * with nothing in them are dropped for the same reason.
 */
export default function StatusLegend({ plots, status, show }) {
  const tally = useMemo(
    () => (show ? statusTally(plots, status) : null),
    [plots, status, show],
  );
  if (!show || !tally) return null;

  return (
    <>
      <style>{`
        .status-legend {
          position: absolute;
          left: 14px;
          bottom: calc(28px + env(safe-area-inset-bottom, 0px));
          z-index: 6;
          display: flex;
          flex-wrap: wrap;
          gap: clamp(8px, 2vw, 14px);
          padding: clamp(8px, 2vw, 11px) clamp(10px, 3vw, 14px);
          background: ${L_PAPER};
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          border: 1px solid ${L_LINE};
          border-radius: 12px;
          box-shadow: ${L_SHADOW};
          max-width: calc(100vw - 28px);
          box-sizing: border-box;
        }
        .status-legend__item {
          display: flex;
          align-items: center;
          gap: 7px;
        }
        .status-legend__dot {
          width: 11px;
          height: 11px;
          border-radius: 3px;
          flex-shrink: 0;
        }
        .status-legend__label {
          font: 500 12px/1 ${L_FONT};
          color: ${L_INK};
          white-space: nowrap;
        }
        .status-legend__count {
          font: 400 12px/1 ${L_FONT};
          color: #8B96A3;
        }

        /* Phone: only as wide as its two entries, so the Status switch
           on the right stays clear */
        @media (max-width: 600px) {
          .status-legend {
            left: 8px;
            flex-wrap: nowrap;
            gap: 10px;
            padding: 8px 10px;
            border-radius: 10px;
          }
          .status-legend__item { gap: 5px; }
          .status-legend__label,
          .status-legend__count { font-size: 11px; }
          .status-legend__dot { width: 10px; height: 10px; }
        }

        /* Very narrow phones: one entry per line */
        @media (max-width: 359px) {
          .status-legend { flex-direction: column; gap: 6px; padding: 5px 8px; }
        }
      `}</style>
      <div className="status-legend">
        {STATUS_KEYS.map((k) => (
          <div key={k} className="status-legend__item">
            <span
              className="status-legend__dot"
              style={{
                background: STATUS[k].dot,
                border: k === 'available' ? '1px solid #A89C8C' : 'none',
              }}
            />
            <span className="status-legend__label">{STATUS[k].label}</span>
            <span className="status-legend__count">{tally[k]}</span>
          </div>
        ))}
      </div>
    </>
  );
}