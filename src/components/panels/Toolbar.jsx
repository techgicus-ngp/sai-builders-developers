// components/map/MapHeader.jsx
import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import prospera from '../../assets/sai-logo.png';
import '../../styles/home.css';
import { loadMapMeta } from '../../firebase/mapRepo';
import { useCurrentMapId } from '../../hooks/useCurrentMapId';
import { headerRows, projectInfoFor } from '../../config/projectInfo';

/* The project's name, read from the map document in Firestore — the same
   `name` the home cards and the quotation use. loadMapMeta caches per map
   id, so this costs no extra read when the layout has already loaded it.
   Returns '' until the name arrives (or if the map has none), so the
   header never flashes a wrong project. */
function useProjectName(mapId) {
  const [name, setName] = useState('');

  useEffect(() => {
    let alive = true;
    setName('');
    if (!mapId) return undefined;
    loadMapMeta(mapId)
      .then((m) => {
        if (alive) setName(String(m?.name || m?.title || '').trim());
      })
      .catch(() => { /* leave the logo alone */ });
    return () => { alive = false; };
  }, [mapId]);

  return name;
}

/* Name beside the logo. Kept here, not in home.css, so the header works
   the same wherever it is mounted. */
/* Fixed type sizes and a fixed card size, so every project lines up the
   same way. Latin and Devanagari share one font stack. */
const CSS = `
.mh-logos:has(.mh-proj) { box-sizing: border-box; width: fit-content; height: 84px;
  max-width: calc(100vw - 150px); gap: 16px; padding: 0 18px; }
.mh-proj { flex: 0 1 auto; min-width: 0; display: flex; flex-direction: column;
  justify-content: center; gap: 6px; font-family: 'Noto Sans', 'Noto Sans Devanagari', 'Nirmala UI', system-ui, sans-serif; }
.mh-proj-name { font-size: 18px; font-weight: 700; line-height: 24px; color: #1A1612;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mh-facts { display: flex; margin: 0; }
.mh-facts > div + div { border-left: 1px solid #E3D9CB; padding-left: 16px; }
.mh-facts > div { min-width: 0; padding-right: 16px; }
.mh-facts > div:last-child { padding-right: 0; }
.mh-facts dt { font-size: 11px; font-weight: 500; line-height: 16px; color: #6F655B; }
.mh-facts dd { margin: 0; font-size: 14px; font-weight: 700; line-height: 20px; color: #1A1612;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
@media (max-width: 600px) {
  .mh-logos:has(.mh-proj) { width: calc(100vw - 122px); max-width: none; height: 76px; gap: 8px; padding: 0 8px; }
  .mh-logos:has(.mh-proj) .mh-logo { height: auto; width: 56px; flex: 0 0 56px; }
  .mh-proj { flex: 1 1 0; gap: 4px; }
  .mh-facts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .mh-proj-name { font-size: 13px; line-height: 18px; }
  .mh-facts > div + div { padding-left: 6px; }
  .mh-facts > div, .mh-facts > div:last-child { padding-right: 2px; }
  .mh-facts dt { font-size: 10px; line-height: 14px; }
  .mh-facts dd { font-size: 11px; line-height: 16px; white-space: normal; }
}
`;

/**
 * The header over the map: back arrow, logo, and the project's name.
 *
 * WHICH PROJECT: the map id is read from the link (/maps/<id> or
 * /share/maps/<id>), falling back to the configured MAP_ID where the
 * route has none, and the name is loaded from that map's Firestore
 * document. Pass `projectId` to override the id, or `projectName` to
 * override the name outright.
 */
export default function MapHeader({
  onBack, showBack, projectId, projectName,
}) {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();

  /* A share link opens on a device that has no app behind it, so "Back"
     would land the customer on a page they were never meant to see. The
     control is not rendered at all there. An explicit showBack from the
     parent always wins. */
  const isShared = pathname.startsWith('/share')
    || new URLSearchParams(search).has('share');

  const visible = showBack ?? !isShared;
  const back = onBack || (() => navigate('/'));

  const id = useCurrentMapId(projectId);
  const loadedName = useProjectName(projectName ? null : id);
  /* a timestamp saved onto the end of a map's name is not shown */
  const name = (projectName || loadedName).replace(/\s*\d{4}-\d{2}-\d{2}T[\d:.]+Z?$/, '');
  const facts = headerRows(projectInfoFor(id));
  const hasText = Boolean(name) || facts.length > 0;

  return (
    <div className="mh">
      <style>{CSS}</style>

      {visible && (
        <button type="button" className="mh-back" onClick={back} aria-label="Back">
          ‹
        </button>
      )}

      <div className="mh-logos">
        <img src={prospera} alt="Matoshree Land Developers" className="mh-logo" />
        {hasText && <span className="mh-rule" />}
        {hasText && (
          <div className="mh-proj">
            {name && <div className="mh-proj-name" title={name}>{name}</div>}
            {facts.length > 0 && (
              <dl className="mh-facts">
                {facts.map((f) => (
                  <div key={f.key}>
                    <dt>{f.label}</dt>
                    <dd>{f.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
