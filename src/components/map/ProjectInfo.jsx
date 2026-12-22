import React, { useEffect, useRef, useState } from 'react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useCurrentMapId } from '../../hooks/useCurrentMapId';
import {
  INFO_LABELS, infoContacts, infoRows, projectInfoFor,
} from '../../config/projectInfo';

/* bright theme: the header card's white, with the logo's browns */
const INK = '#1A1612';
const SOFT = '#6F655B';
const BRICK = '#8A3B1E';
const PAPER = 'linear-gradient(180deg, #FFFFFF 0%, #FAF8F4 100%)';
const LINE = '#E8E0D4';
const TINT = '#F6EEE3';
const MR = "'Noto Sans Devanagari', 'Nirmala UI', 'Mangal', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

/* same line DocButtons draws between a card and a round button */
const PHONE_QUERY = '(max-width: 599px)';

const CSS = `
.pji-head:focus-visible,.pji-fab:focus-visible,.pji-tel:focus-visible{outline:2px solid ${BRICK};outline-offset:2px}
@keyframes pji-in{from{opacity:0;transform:translateY(6px) scale(.98)}to{opacity:1;transform:none}}
.pji-panel{animation:pji-in .16s ease-out}
@media (prefers-reduced-motion:reduce){.pji-panel{animation:none}}
`;

const svgProps = {
  width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none',
  stroke: 'currentColor', strokeWidth: 1.8,
  strokeLinecap: 'round', strokeLinejoin: 'round',
  style: { display: 'block', flex: 'none' },
};
const IconInfo = () => (
  <svg {...svgProps}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5" />
    <path d="M12 7.6v.2" />
  </svg>
);
const IconClose = () => (
  <svg {...svgProps} width="16" height="16"><path d="M6 6l12 12M18 6 6 18" /></svg>
);
const IconChevron = ({ up }) => (
  <svg
    {...svgProps} width="14" height="14"
    style={{ ...svgProps.style, transform: up ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }}
  >
    <path d="m6 9 6 6 6-6" />
  </svg>
);
const IconPhone = () => (
  <svg {...svgProps} width="15" height="15">
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
  </svg>
);

function Row({ label, value }) {
  const lines = String(value).split('\n').filter(Boolean);
  return (
    <div style={{ display: 'grid', gap: 2 }}>
      <span style={{ font: `500 11px/1.3 ${MR}`, color: SOFT }}>{label}</span>
      <div style={{ display: 'grid', gap: 4 }}>
        {lines.map((line, i) => (
          <span
            key={`${i}-${line}`}
            style={{ font: `600 13.5px/1.35 ${MR}`, color: INK, overflowWrap: 'anywhere' }}
          >
            {line}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Project information on the map, in Marathi — land owner, developer and
 * booking contact. Mauza, gat number and area are in the header.
 *
 * WHICH PROJECT: the map id in the link, looked up in config/projectInfo.js.
 * A map with no entry there renders nothing.
 *
 *   Desktop / tablet  a card with a collapsible header, open by default.
 *   Phone             a round 44 px button that opens the same card as a
 *                     popover; closes on an outside tap, Escape or its ×.
 *
 * Sits at the bottom-left of the map — position is the parent's job, not this component's.
 */
export default function ProjectInfo({ mapId: mapIdProp }) {
  const mapId = useCurrentMapId(mapIdProp);
  const info = projectInfoFor(mapId);

  const phone = useMediaQuery(PHONE_QUERY);
  const [open, setOpen] = useState(!phone);
  const wrapRef = useRef(null);

  useEffect(() => { setOpen(!phone); }, [phone]);

  useEffect(() => {
    if (!phone || !open) return undefined;
    const away = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const key = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', key);
    };
  }, [phone, open]);

  if (!info) return null;

  const rows = infoRows(info);
  const contacts = infoContacts(info);
  const wide = open || phone;

  const panel = (
    <div
      className="pji-panel"
      role={phone ? 'dialog' : 'region'}
      aria-label={INFO_LABELS.title}
      style={{
        width: phone
          ? 'min(320px, calc(100vw - 24px))'
          : (open ? 'clamp(240px, 22vw, 290px)' : 'auto'),
        background: PAPER,
        border: `1px solid ${LINE}`,
        borderRadius: 16,
        boxShadow: '0 8px 24px rgba(40,25,10,0.28)',
        overflow: 'hidden',
      }}
    >
      <button
        type="button"
        className="pji-head"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        style={{
          width: '100%', minHeight: wide ? 44 : 38,
          display: 'flex', alignItems: 'center', gap: 8,
          padding: wide ? '0 12px' : '0 10px', cursor: 'pointer',
          background: 'transparent', border: 'none', color: INK,
          font: `700 13px/1 ${MR}`,
          WebkitTapHighlightColor: 'transparent',
          WebkitAppearance: 'none', appearance: 'none',
        }}
      >
        <span style={{ color: BRICK, display: 'grid' }}><IconInfo /></span>
        <span style={{ flex: wide ? 1 : 'none', textAlign: 'left' }}>{INFO_LABELS.title}</span>
        {phone ? <IconClose /> : <IconChevron up={!open} />}
      </button>

      {open && (
        <div
          style={{
            display: 'grid', gap: 12, padding: '4px 14px 14px',
            maxHeight: 'min(46vh, 380px, calc(100dvh - 220px))',
            overflowY: 'auto', WebkitOverflowScrolling: 'touch',
          }}
        >
          {rows.map((r) => <Row key={r.key} label={r.label} value={r.value} />)}

          {contacts.length > 0 && (
            <div style={{ display: 'grid', gap: 6 }}>
              <span style={{ font: `500 11px/1.3 ${MR}`, color: SOFT }}>
                {INFO_LABELS.contact}
              </span>
              {contacts.map((c) => (
                <a
                  key={c.phone}
                  className="pji-tel"
                  href={`tel:${String(c.phone).replace(/[^\d+]/g, '')}`}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8, minHeight: 40,
                    padding: '0 10px', borderRadius: 10, textDecoration: 'none',
                    border: `1px solid ${LINE}`, background: TINT,
                    color: INK, font: `600 13.5px/1.2 ${MR}`,
                    WebkitTapHighlightColor: 'transparent',
                  }}
                >
                  <span style={{ color: BRICK, display: 'grid' }}><IconPhone /></span>
                  <span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
                    {c.name ? `${c.name} · ` : ''}{c.phone}
                  </span>
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div
      ref={wrapRef}
      onPointerDown={(e) => e.stopPropagation()}
      style={{ display: 'grid', justifyItems: 'start' }}
    >
      <style>{CSS}</style>

      {phone && !open && (
        <button
          type="button"
          className="pji-fab"
          onClick={() => setOpen(true)}
          title={INFO_LABELS.title}
          aria-label={INFO_LABELS.title}
          aria-expanded="false"
          style={{
            width: 44, height: 44, padding: 0,
            display: 'grid', placeItems: 'center',
            background: PAPER, color: BRICK,
            border: `1px solid ${LINE}`, borderRadius: 22,
            cursor: 'pointer', touchAction: 'manipulation',
            boxShadow: '0 4px 14px rgba(40,25,10,0.3)',
            WebkitTapHighlightColor: 'transparent',
            WebkitAppearance: 'none', appearance: 'none',
          }}
        >
          <IconInfo />
        </button>
      )}

      {(!phone || open) && panel}
    </div>
  );
}
