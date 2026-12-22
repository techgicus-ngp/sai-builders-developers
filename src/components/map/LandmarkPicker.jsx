import React, { useEffect, useState } from 'react';
import { L_BRAND, L_FONT, L_INK, L_LINE, L_PAPER, L_SHADOW, L_TINT } from '../../theme/light';

/* Set-up tool, shown only with ?pick=1 in the link: choose a landmark,
   click its real position on the map, then copy the list into
   config/landmarks.js. Nothing is saved until you do that. */
export default function LandmarkPicker({ maps, map, list, onChange }) {
  const [active, setActive] = useState(list[0]?.id);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!maps || !map) return undefined;
    const h = map.addListener('click', (e) => {
      if (e.stop) e.stop(); // no Google pop-up over a business pin
      const lat = Number(e.latLng.lat().toFixed(7));
      const lng = Number(e.latLng.lng().toFixed(7));
      const i = list.findIndex((l) => l.id === active);
      onChange(list.map((l) => (l.id === active ? { ...l, lat, lng } : l)));
      if (list[i + 1]) setActive(list[i + 1].id);
      setCopied(false);
    });
    return () => maps.event.removeListener(h);
  }, [maps, map, list, active, onChange]);

  const code = `export const PARBHANI_LANDMARKS = ${JSON.stringify(list, null, 2)};`;
  const btn = {
    textAlign: 'left', padding: '8px 10px', borderRadius: 8, cursor: 'pointer',
    font: `600 13px/1.3 ${L_FONT}`, color: L_INK, border: `1px solid ${L_LINE}`,
  };

  return (
    <div style={{
      position: 'absolute', zIndex: 20, top: 110, left: 14, width: 260,
      display: 'grid', gap: 6, padding: 10, borderRadius: 12,
      background: L_PAPER, boxShadow: L_SHADOW,
    }}
    >
      <b style={{ font: `700 13px/1.3 ${L_FONT}`, color: L_INK }}>Click each place on the map</b>
      {list.map((l) => (
        <button
          key={l.id}
          type="button"
          onClick={() => setActive(l.id)}
          style={{ ...btn, background: l.id === active ? L_TINT : L_PAPER, borderColor: l.id === active ? L_BRAND : L_LINE }}
        >
          {l.lat == null ? '○' : '✓'} {l.name}
        </button>
      ))}
      <button
        type="button"
        onClick={() => navigator.clipboard.writeText(code).then(() => setCopied(true))}
        style={{ ...btn, textAlign: 'center', background: L_BRAND, color: '#FFFFFF' }}
      >
        {copied ? 'Copied' : 'Copy'}
      </button>
      <textarea readOnly value={code} rows={3} onFocus={(e) => e.target.select()} style={{ fontSize: 11 }} />
    </div>
  );
}
