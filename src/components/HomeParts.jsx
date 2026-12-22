import React, { useState } from 'react';
import logo from '../assets/sai-logo.png';

export const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});
export const plain = new Intl.NumberFormat('en-IN');
export const shortDate = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit', month: 'short', year: '2-digit',
});

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

export function SearchIcon({ width = 16, height = 16, ...rest }) {
  return (
    <svg viewBox="0 0 24 24" width={width} height={height} {...stroke} {...rest} aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.6-3.6" />
    </svg>
  );
}

export function CloseIcon({ width = 16, height = 16, ...rest }) {
  return (
    <svg viewBox="0 0 24 24" width={width} height={height} {...stroke} {...rest} aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function DocIcon({ width = 16, height = 16, ...rest }) {
  return (
    <svg viewBox="0 0 24 24" width={width} height={height} {...stroke} {...rest} aria-hidden="true">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5M9 13h6M9 17h4" />
    </svg>
  );
}

export function MapIcon({ width = 16, height = 16, ...rest }) {
  return (
    <svg viewBox="0 0 24 24" width={width} height={height} {...stroke} {...rest} aria-hidden="true">
      <path d="M9 4L3 6.5v13L9 17l6 2.5 6-2.5v-13L15 7 9 4z" />
      <path d="M9 4v13M15 7v12.5" />
    </svg>
  );
}

export function CameraIcon({ width = 16, height = 16, ...rest }) {
  return (
    <svg viewBox="0 0 24 24" width={width} height={height} {...stroke} {...rest} aria-hidden="true">
      <path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.7l1.2-2h6.2l1.2 2h1.7A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z" />
      <circle cx="12" cy="12.5" r="3.2" />
    </svg>
  );
}

export function SignOutIcon({ width = 16, height = 16, ...rest }) {
  return (
    <svg viewBox="0 0 24 24" width={width} height={height} {...stroke} {...rest} aria-hidden="true">
      <path d="M15 17v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v2" />
      <path d="M19 12H9m10 0l-3-3m3 3l-3 3" />
    </svg>
  );
}

export function ShareIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
    </svg>
  );
}

function Chevron({ open }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={16}
      height={16}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ transform: open ? 'rotate(0deg)' : 'rotate(180deg)' }}
      className="hp-chev"
      aria-hidden="true"
    >
      <path d="M15 6l-6 6 6 6" />
    </svg>
  );
}

export function Avatar({ name, size = 40 }) {
  const clean = name?.trim() || '';
  const initial = clean ? clean[0].toUpperCase() : 'S';

  return (
    <div
      className="hp-avatar"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.42,
        background: 'linear-gradient(135deg, #b0472a, #5c1a1f)',
      }}
      aria-hidden="true"
    >
      {initial}
    </div>
  );
}

export function StatBar({ quotationCount, totalValue, mapCount }) {
  return (
    <div className="hp-statbar">
      <StatSegment label="Quotations" value={String(quotationCount)} />
      <StatSegment label="Total value" value={inr.format(totalValue)} />
      <StatSegment label="Maps" value={String(mapCount)} />
    </div>
  );
}

function StatSegment({ label, value }) {
  return (
    <div className="hp-stat">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

export function FilterChip({
  label, value, selected, onSelect, count,
}) {
  const on = selected === value;
  return (
    <button
      type="button"
      className={`hp-chip${on ? ' is-on' : ''}`}
      aria-pressed={on}
      onClick={() => onSelect(value)}
    >
      {label}
      {typeof count === 'number' && <span className="hp-chip-count">{count}</span>}
    </button>
  );
}

export function EmptyState({
  title, body, searching, action,
}) {
  return (
    <div className="hp-empty">
      <div className={`hp-empty-badge${searching ? ' is-search' : ''}`}>
        {searching ? <SearchIcon width={22} height={22} /> : <DocIcon width={22} height={22} />}
      </div>
      <h3>{title}</h3>
      <p>{body}</p>
      {action}
    </div>
  );
}

export function SearchBar({ value, onChange, placeholder }) {
  return (
    <div className="hp-search">
      <SearchIcon className="hp-search-icon" />
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button
          type="button"
          className="hp-search-clear"
          onClick={() => onChange('')}
          aria-label="Clear search"
        >
          <CloseIcon width={14} height={14} />
        </button>
      )}
    </div>
  );
}

export function NavRail({
  tabs, active, onSelect, userName, userRole, onSignOut,
}) {
  const [open, setOpen] = useState(true);

  return (
    <nav className={`hp-rail${open ? '' : ' is-collapsed'}`} aria-label="Main">
      <div className="hp-rail-head">
        <div className="hp-rail-brand">
          <span className="hp-rail-logo-wrap">
            <img src={logo} alt="Sai Builders" />
          </span>
          <span className="hp-rail-brand-text">
            <b>Sai Builders</b>
          </span>
        </div>
        <button
          type="button"
          className="hp-rail-collapse"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Collapse sidebar' : 'Expand sidebar'}
          title={open ? 'Collapse sidebar' : 'Expand sidebar'}
        >
          <Chevron open={open} />
        </button>
      </div>

      {userName && (
        <div className="hp-rail-user">
          <Avatar name={userName} size={open ? 40 : 34} />
          <div className="hp-rail-user-text">
            <strong title={userName}>{userName}</strong>
            {userRole && <span className="hp-rail-role">{userRole}</span>}
          </div>
        </div>
      )}

      <ul className="hp-rail-nav">
        {tabs.map((t, i) => {
          const on = active === i;
          return (
            <li key={t.key}>
              <button
                type="button"
                className={`hp-rail-item${on ? ' is-on' : ''}`}
                aria-current={on ? 'page' : undefined}
                onClick={() => onSelect(i)}
                title={open ? undefined : t.label}
              >
                <span className="hp-rail-mark" aria-hidden="true" />
                <span className="hp-rail-icon" aria-hidden="true">{t.icon}</span>
                <span className="hp-rail-label">{t.label}</span>
                {typeof t.count === 'number' && (
                  <span className="hp-rail-count">{t.count}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {onSignOut && (
        <div className="hp-rail-foot">
          <button
            type="button"
            className="hp-rail-item hp-rail-signout"
            onClick={onSignOut}
            title={open ? undefined : 'Sign out'}
          >
            <span className="hp-rail-mark" aria-hidden="true" />
            <span className="hp-rail-icon" aria-hidden="true"><SignOutIcon /></span>
            <span className="hp-rail-label">Sign out</span>
          </button>
        </div>
      )}
    </nav>
  );
}

export function HomePartsStyles() {
  return (
    <style>{`
      /* ── Avatar ───────────────────────────────────────────────── */
      .hp-avatar {
        display: grid;
        place-items: center;
        flex: 0 0 auto;
        border-radius: 50%;
        color: #FFFFFF;
        font-weight: 700;
        letter-spacing: 0.02em;
        box-shadow: 0 4px 12px rgba(92, 26, 31, 0.25);
      }

      /* ── Stat bar ─────────────────────────────────────────────── */
      .hp-statbar {
        display: flex;
        flex-wrap: wrap;
        align-items: stretch;
        padding: 14px 4px;
        background: #ffffff;
        border: 1px solid rgba(90, 62, 27, 0.14);
        border-radius: 16px;
        box-shadow: 0 14px 32px -28px rgba(90, 62, 27, 0.45);
      }
      .hp-stat {
        flex: 1 1 0;
        min-width: 96px;
        padding: 0 16px;
        text-align: center;
      }
      .hp-stat + .hp-stat {
        border-left: 1px solid rgba(90, 62, 27, 0.14);
      }
      .hp-stat strong {
        display: block;
        font-family: 'Zilla Slab', Georgia, serif;
        font-size: 21px;
        font-weight: 700;
        color: #5c1a1f;
        font-variant-numeric: tabular-nums;
      }
      .hp-stat span {
        display: block;
        margin-top: 3px;
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: #7a655a;
      }
      @media (max-width: 600px) {
        .hp-stat { padding: 0 10px; }
        .hp-stat strong { font-size: 17px; }
      }

      /* ── Chips ────────────────────────────────────────────────── */
      .hp-chip {
        display: inline-flex;
        align-items: center;
        min-height: 36px;
        padding: 0 15px;
        border: 1px solid rgba(90, 62, 27, 0.18);
        border-radius: 999px;
        background: #ffffff;
        color: #7a655a;
        font: 600 13px/1 inherit;
        cursor: pointer;
        white-space: nowrap;
        touch-action: manipulation;
        transition: color 160ms ease, background 160ms ease, border-color 160ms ease;
      }
      .hp-chip.is-on {
        color: #ffffff;
        background: #5c1a1f;
        border-color: #5c1a1f;
      }
      .hp-chip-count {
        margin-left: 7px;
        opacity: 0.78;
        font-variant-numeric: tabular-nums;
      }
      @media (hover: hover) {
        .hp-chip:not(.is-on):hover {
          color: #5c1a1f;
          border-color: rgba(92, 26, 31, 0.4);
        }
      }

      /* ── Search ───────────────────────────────────────────────── */
      .hp-search {
        position: relative;
        display: flex;
        align-items: center;
      }
      .hp-search-icon {
        position: absolute;
        left: 13px;
        color: #7a655a;
        pointer-events: none;
      }
      .hp-search input {
        width: 100%;
        box-sizing: border-box;
        min-height: 44px;
        padding: 0 40px;
        border: 1px solid rgba(90, 62, 27, 0.18);
        border-radius: 12px;
        background: #ffffff;
        color: #3a2418;
        font-size: 14px;
        outline: none;
        transition: border-color 160ms ease, box-shadow 160ms ease;
      }
      .hp-search input::placeholder { color: #9c887d; }
      .hp-search input:focus {
        border-color: #b0472a;
        box-shadow: 0 0 0 3px rgba(176, 71, 42, 0.10);
      }
      .hp-search input::-webkit-search-decoration,
      .hp-search input::-webkit-search-cancel-button {
        -webkit-appearance: none;
        appearance: none;
      }
      .hp-search-clear {
        position: absolute;
        right: 8px;
        display: grid;
        place-items: center;
        width: 28px;
        height: 28px;
        border: none;
        border-radius: 50%;
        background: transparent;
        color: #7a655a;
        cursor: pointer;
      }
      .hp-search-clear:hover {
        background: rgba(90, 62, 27, 0.08);
        color: #3a2418;
      }

      /* ── Empty state ──────────────────────────────────────────── */
      .hp-empty {
        display: grid;
        justify-items: center;
        gap: 6px;
        padding: 46px 22px;
        text-align: center;
        background: #ffffff;
        border: 1px solid rgba(90, 62, 27, 0.14);
        border-radius: 20px;
      }
      .hp-empty-badge {
        display: grid;
        place-items: center;
        width: 52px;
        height: 52px;
        margin-bottom: 6px;
        border-radius: 16px;
        background: rgba(92, 26, 31, 0.08);
        border: 1px solid rgba(92, 26, 31, 0.14);
        color: #5c1a1f;
      }
      .hp-empty-badge.is-search {
        color: #b0472a;
        background: rgba(176, 71, 42, 0.10);
        border-color: rgba(176, 71, 42, 0.28);
      }
      .hp-empty h3 {
        margin: 0;
        font-family: 'Zilla Slab', Georgia, serif;
        font-size: 19px;
        font-weight: 700;
        color: #5c1a1f;
      }
      .hp-empty p {
        margin: 0;
        max-width: 36ch;
        font-size: 13.5px;
        line-height: 1.65;
        color: #7a655a;
      }

      /* ── Nav rail ─────────────────────────────────────────────── */
      .hp-rail {
        --rail-w: 264px;
        --rail-w-collapsed: 76px;
        --rail-pad: 14px;

        position: sticky;
        top: 0;
        display: flex;
        flex-direction: column;
        flex: 0 0 var(--rail-w);
        width: var(--rail-w);
        height: 100vh;
        padding: 18px var(--rail-pad) 14px;
        box-sizing: border-box;
        background: #fffcf7;
        border-right: 1px solid rgba(90, 62, 27, 0.14);
        box-shadow: 8px 0 28px -24px rgba(90, 62, 27, 0.35);
        transition: flex-basis 240ms cubic-bezier(0.2, 0, 0, 1),
                    width 240ms cubic-bezier(0.2, 0, 0, 1);
      }
      .hp-rail::before {
        content: '';
        position: absolute;
        left: 0; right: 0; top: 0;
        height: 3px;
        background: linear-gradient(90deg, #5a3e1b 0 55%, #c8102e 55% 70%, #c8733a 70%);
      }
      .hp-rail.is-collapsed {
        flex-basis: var(--rail-w-collapsed);
        width: var(--rail-w-collapsed);
        --rail-pad: 10px;
      }
      .hp-rail.is-collapsed .hp-rail-label,
      .hp-rail.is-collapsed .hp-rail-user-text,
      .hp-rail.is-collapsed .hp-rail-count,
      .hp-rail.is-collapsed .hp-rail-brand {
        display: none;
      }
      .hp-rail-head {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 44px;
      }
      .hp-rail.is-collapsed .hp-rail-head { justify-content: center; }
      .hp-rail-brand {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .hp-rail-logo-wrap {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 4px 7px;
        border: 1px solid rgba(90, 62, 27, 0.14);
        border-radius: 10px;
        background: #ffffff;
      }
      .hp-rail-brand img {
        display: block;
        height: 28px;
        width: auto;
      }
      .hp-rail-brand-text {
        display: flex;
        flex-direction: column;
        gap: 2px;
        line-height: 1;
        min-width: 0;
      }
      .hp-rail-brand-text b {
        font-family: 'Zilla Slab', Georgia, serif;
        font-size: 16px;
        font-weight: 700;
        color: #5c1a1f;
        white-space: nowrap;
      }
      .hp-rail-brand-text em {
        font-family: 'Zilla Slab', Georgia, serif;
        font-style: normal;
        font-size: 9.5px;
        font-weight: 600;
        color: #b0472a;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        white-space: nowrap;
      }

      .hp-rail-collapse {
        display: grid;
        place-items: center;
        flex: 0 0 30px;
        width: 30px;
        height: 30px;
        border: 1px solid rgba(90, 62, 27, 0.14);
        border-radius: 8px;
        background: #ffffff;
        color: #7a655a;
        cursor: pointer;
        transition: color 160ms ease, background 160ms ease;
      }
      .hp-rail-collapse:hover {
        color: #5c1a1f;
        background: rgba(92, 26, 31, 0.06);
      }
      .hp-chev { transition: transform 220ms cubic-bezier(0.2, 0, 0, 1); }

      .hp-rail-user {
        display: flex;
        align-items: center;
        gap: 11px;
        min-width: 0;
        margin: 16px 0;
        padding-bottom: 16px;
        border-bottom: 1px solid rgba(90, 62, 27, 0.12);
      }
      .hp-rail.is-collapsed .hp-rail-user { justify-content: center; }
      .hp-rail-user-text { min-width: 0; }
      .hp-rail-user-text strong {
        display: block;
        font-size: 14px;
        font-weight: 700;
        color: #3a2418;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
      .hp-rail-role {
        display: block;
        margin-top: 2px;
        font-size: 10px;
        font-weight: 600;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: #7a655a;
      }

      .hp-rail-nav {
        flex: 1;
        margin: 0;
        padding: 0;
        list-style: none;
        overflow-y: auto;
        overflow-x: hidden;
      }
      .hp-rail-nav li + li { margin-top: 4px; }

      .hp-rail-item {
        position: relative;
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        min-height: 44px;
        padding: 0 12px;
        box-sizing: border-box;
        border: none;
        border-radius: 11px;
        background: transparent;
        color: #6b564b;
        font: 600 14px/1 inherit;
        text-align: left;
        cursor: pointer;
        touch-action: manipulation;
        transition: color 160ms ease, background 160ms ease;
      }
      .hp-rail.is-collapsed .hp-rail-item {
        justify-content: center;
        padding: 0;
      }
      .hp-rail-item:hover {
        color: #5c1a1f;
        background: rgba(92, 26, 31, 0.06);
      }
      .hp-rail-item:focus-visible {
        outline: 2px solid #c8733a;
        outline-offset: -2px;
      }
      .hp-rail-item.is-on {
        color: #5c1a1f;
        background: rgba(92, 26, 31, 0.09);
      }
      .hp-rail-mark {
        position: absolute;
        left: 0;
        top: 50%;
        width: 3px;
        height: 20px;
        margin-top: -10px;
        border-radius: 0 3px 3px 0;
        background: #b0472a;
        transform: scaleY(0);
        transform-origin: center;
        transition: transform 200ms cubic-bezier(0.2, 0, 0, 1);
      }
      .hp-rail-item.is-on .hp-rail-mark { transform: scaleY(1); }
      .hp-rail-icon {
        display: grid;
        place-items: center;
        flex: 0 0 20px;
        width: 20px;
      }
      .hp-rail-label {
        min-width: 0;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
      .hp-rail-count {
        margin-left: auto;
        padding: 3px 8px;
        border-radius: 999px;
        background: rgba(90, 62, 27, 0.09);
        font-size: 11px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        color: #5a3e1b;
      }
      .hp-rail-item.is-on .hp-rail-count {
        background: #5c1a1f;
        color: #ffffff;
      }

      .hp-rail-foot {
        padding-top: 12px;
        border-top: 1px solid rgba(90, 62, 27, 0.12);
      }
      .hp-rail-signout { color: #7a655a; }
      .hp-rail-signout:hover {
        color: #c8102e;
        background: rgba(200, 16, 46, 0.08);
      }

      @media (max-width: 900px) {
        .hp-rail { display: none; }
      }
      @media (prefers-reduced-motion: reduce) {
        .hp-rail, .hp-rail-mark, .hp-chev { transition: none; }
      }
    `}</style>
  );
}
