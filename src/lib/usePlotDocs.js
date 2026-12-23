// src/lib/usePlotDocs.js
//
// YOUR FIRESTORE SHAPE (from the recording):
//
//   <map document>                       e.g. maps/BT1meSHc2TcPf3f0VOrb
//     <someArrayField>: [                ← the plots, one entry each
//       { plotNo: "02", plotId: 2, srNo: "02", status, type: "plot",
//         area: 140.591, areaSqFt: 1513.31,
//         corners: [ {lat,lng}, ... ],
//         edges:   [ {distance, bearingDeg, direction, isCurved, index}, ... ],
//         plan: { corner: false, sides: [ {exact, printed}, ... ] },
//         ... },
//       ...
//     ]
//
// Plots are NOT separate documents, so this listens to ONE document and
// finds the plots array inside it by itself (the first array whose
// entries carry plotNo + plan / corners). Set PLOTS_FIELD if you want to
// name it explicitly.
//
// Returns name -> plot entry, indexed under plotNo, srNo, plotId and
// their "02" / "2" forms, so the map's plot name always finds it.

import { useEffect, useState } from 'react';
import { doc, onSnapshot, getFirestore } from 'firebase/firestore';
/* No import of your firebase file: getFirestore() returns the Firestore
   of the Firebase app your project already initialises (initializeApp),
   so this works wherever that file lives. */
import { keyVariants } from './plotSides';

/* Name of the array field holding the plots, if you know it (e.g.
   'plots'). null = find it automatically. */
const PLOTS_FIELD = null;

/* Fields that may hold the plot number. First ones win on a clash. */
const NAME_FIELDS = ['plotNo', 'srNo', 'plotId', 'plotNumber', 'name', 'number', 'title'];

const looksLikePlot = (o) => o && typeof o === 'object'
  && ('plotNo' in o || 'srNo' in o || 'plotId' in o)
  && ('edges' in o || 'plan' in o || 'corners' in o || 'area' in o);

/* The plots array inside the map document, wherever it is. Also accepts
   a {0:..,1:..} map, which is how Firestore sometimes stores arrays. */
function findPlots(data) {
  if (!data) return [];
  const asList = (v) => {
    if (Array.isArray(v)) return v;
    if (v && typeof v === 'object') return Object.values(v);
    return [];
  };
  if (PLOTS_FIELD) return asList(data[PLOTS_FIELD]);
  for (const [k, v] of Object.entries(data)) {
    const list = asList(v);
    if (list.some(looksLikePlot)) {
      // eslint-disable-next-line no-console
      console.log(`[usePlotDocs] plots found in field "${k}" (${list.length} entries)`);
      return list;
    }
  }
  return [];
}

/* name -> plot entry. Exported so a parent that ALREADY has the map
   document loaded can build plotDocs without a second listener:
     const plotDocs = useMemo(() => indexPlots(mapData), [mapData]);   */
export function indexPlots(mapData) {
  const m = {};
  const plots = findPlots(mapData).filter(looksLikePlot);
  /* ONE FIELD AT A TIME, across all plots. plotNo is what the map shows,
     so every plotNo is claimed first; srNo and plotId only fill names no
     plotNo already took. (plotId differs from plotNo — plot 83 has
     plotId 79 — and indexing all fields of each plot in turn let plot
     83 steal the name "79" from the real plot 79.) */
  NAME_FIELDS.forEach((f) => {
    plots.forEach((p) => {
      keyVariants(p[f]).forEach((k) => {
        if (!(k in m)) m[k] = p;
      });
    });
  });
  return m;
}

/**
 * docPath — the MAP document, e.g. `maps/${mapId}`. Use the same
 * collection and id your app already reads the plot status from.
 */
export function usePlotDocs(docPath) {
  const [docs, setDocs] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  /* what happened, for the on-screen status box in PlanMap */
  const [info, setInfo] = useState({ path: docPath, state: 'waiting' });

  useEffect(() => {
    if (!docPath) {
      setInfo({ path: docPath, state: 'no path' });
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    setInfo({ path: docPath, state: 'loading' });

    let unsub = () => {};
    try {
      const db = getFirestore();
      unsub = onSnapshot(
        doc(db, docPath),
        (snap) => {
          if (!snap.exists()) {
            // eslint-disable-next-line no-console
            console.warn(`[usePlotDocs] document "${docPath}" does not exist`);
            setDocs({});
            setInfo({ path: docPath, state: 'document not found' });
          } else {
            const data = snap.data();
            const m = indexPlots(data);
            const plots = new Set(Object.values(m)).size;
            // eslint-disable-next-line no-console
            console.log(`[usePlotDocs] "${docPath}": ${plots} plots`);
            setDocs(m);
            setInfo({
              path: docPath,
              state: plots ? 'ok' : 'no plots array in document',
              plots,
              fields: Object.keys(data).slice(0, 12),
            });
          }
          setLoading(false);
        },
        (err) => {
          // eslint-disable-next-line no-console
          console.error('[usePlotDocs]', docPath, err);
          setError(err);
          setInfo({ path: docPath, state: `error: ${err.code || err.message}` });
          setLoading(false);
        }
      );
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('[usePlotDocs]', err);
      setInfo({ path: docPath, state: `firestore error: ${err.message}` });
      setLoading(false);
    }

    return () => unsub();
  }, [docPath]);

  return { docs, loading, error, info };
}