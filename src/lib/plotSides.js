// src/lib/plotSides.js
//
// One place that knows how a plot's Firestore doc is found and how its
// plan.sides map onto the plot outline. Used by PlanContent (overview),
// PlanMap (screen figures) and DimensionOverlay (raised plot).
//
// Firestore shape:  plan: { corner, sides: [ { exact, printed }, ... ] }
// sides[i] belongs to the edge pts[i] -> pts[i+1].

/* If figures land on the wrong edges, fix it here once for every view:
     SIDE_OFFSET  -> which edge side 0 goes on (0, 1, 2, ...)
     SIDE_REVERSE -> true if the sides run the opposite way round        */
export const SIDE_OFFSET = 0;
export const SIDE_REVERSE = false;

/* true -> logs, once per plot, what was looked up and what was found */
export const DEBUG_DOCS = false;

/* "09", "9", 9, " 9 " all mean the same plot. */
export function keyVariants(v) {
  if (v == null) return [];
  const s = String(v).trim();
  const out = new Set([s, s.toUpperCase()]);
  if (/^\d+$/.test(s)) {
    const n = String(Number(s));
    out.add(n);                 // "09" -> "9"
    out.add(n.padStart(2, '0')); // "9"  -> "09"
    out.add(n.padStart(3, '0')); // "9"  -> "009"
  }
  return [...out];
}

const logged = new Set();

/* The Firestore doc for a plot name, whatever form its key took. */
export function docFor(plotDocs, name) {
  if (!plotDocs || name == null) return null;
  let found = null;
  for (const k of keyVariants(name)) {
    if (plotDocs[k]) { found = plotDocs[k]; break; }
  }
  if (DEBUG_DOCS && !logged.has(String(name))) {
    logged.add(String(name));
    // eslint-disable-next-line no-console
    console.log('[plotSides]', name, found
      ? { found: true, edges: found.edges, sides: found.plan?.sides, keys: Object.keys(found) }
      : { found: false, docsLoaded: Object.keys(plotDocs).length, sampleKeys: Object.keys(plotDocs).slice(0, 10) });
  }
  return found;
}

/* Firestore can hand back an array or a {0:..,1:..} map. */
export function sidesArray(sides) {
  let arr = [];
  if (Array.isArray(sides)) arr = sides;
  else if (sides && typeof sides === 'object') {
    arr = Object.keys(sides)
      .sort((a, b) => Number(a) - Number(b))
      .map((k) => sides[k]);
  }
  return SIDE_REVERSE ? [...arr].reverse() : arr;
}

/* Decimal places a dimension is printed with: 3.900148… → "3.90". */
export const DIM_DECIMALS = 2;

/* The figure for one side: distance (edges), printed / exact
   (plan.sides), or a bare number. */
export function sideText(s) {
  if (s == null) return '';
  const v = typeof s === 'object' ? (s.distance ?? s.printed ?? s.exact) : s;
  if (v === '' || v == null) return '';
  const n = Number(v);
  return Number.isFinite(n) ? n.toFixed(DIM_DECIMALS) : String(v);
}

/* THE plot's dimensions, straight from its Firestore entry:
     1. edges[]      — { distance, index, bearingDeg, direction, isCurved }
                       sorted by `index`; edge i runs corners[i] → corners[i+1]
     2. plan.sides[] — { exact, printed }, only if the plot has no edges */
export function sidesOfDoc(doc) {
  if (!doc) return [];
  const edges = sidesArray(doc.edges);
  const plan = sidesArray(doc.plan?.sides);
  if (edges.length) {
    const ordered = [...edges].sort((a, b) => Number(a?.index ?? 0) - Number(b?.index ?? 0));
    /* an edge with no distance takes plan.sides' value for the same
       position (still Firebase, never measured) */
    return ordered.map((e, i) => {
      const d = Number(e?.distance);
      if (e && e.distance != null && e.distance !== '' && Number.isFinite(d)) return e;
      const p = plan[i];
      const v = p && typeof p === 'object' ? (p.printed ?? p.exact) : p;
      return { ...(e || {}), distance: v ?? null };
    });
  }
  return plan;
}

/* The Firestore sides for one plot, by its name on the map. */
export function sidesOf(plotDocs, name) {
  return sidesOfDoc(docFor(plotDocs, name));
}

/* The plot's own Firestore corners, converted into drawing metres with
   the layout's toDraw(lat, lng). sides[i] runs corners[i] → corners[i+1],
   so these give each figure its exact place — no geometry guessing.
   Returns [] when the doc has no usable corners. */
/* The doc's corners as { lat, lng }, a repeated closing corner dropped.
   Same order and count as cornersOf. */
export function rawCorners(doc) {
  if (!doc) return [];
  let raw = doc.corners;
  if (raw && !Array.isArray(raw) && typeof raw === 'object') {
    raw = Object.keys(raw).sort((a, b) => Number(a) - Number(b)).map((k) => raw[k]);
  }
  if (!Array.isArray(raw)) return [];
  const ll = raw
    .map((c) => {
      const lat = Number(c?.lat ?? c?.latitude ?? c?._lat);
      const lng = Number(c?.lng ?? c?.longitude ?? c?._long);
      return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
    })
    .filter(Boolean);
  if (ll.length > 3) {
    const f = ll[0], l = ll[ll.length - 1];
    if (Math.abs(f.lat - l.lat) < 1e-9 && Math.abs(f.lng - l.lng) < 1e-9) ll.pop();
  }
  return ll.length >= 3 ? ll : [];
}

export function cornersOf(doc, toDraw) {
  if (!doc || typeof toDraw !== 'function') return [];
  return rawCorners(doc).map((c) => toDraw(c.lat, c.lng));
}

/* Compass bearing a -> b in degrees (0 = north, clockwise), from lat/lng. */
export function bearingDeg(a, b) {
  const r = Math.PI / 180;
  const y = Math.sin((b.lng - a.lng) * r) * Math.cos(b.lat * r);
  const x = Math.cos(a.lat * r) * Math.sin(b.lat * r)
    - Math.sin(a.lat * r) * Math.cos(b.lat * r) * Math.cos((b.lng - a.lng) * r);
  return ((Math.atan2(y, x) / r) + 360) % 360;
}

/* The doc's corners, but ONLY if they actually sit on this plot of the
   layout (centres within CORNER_MATCH_M metres). Otherwise [] so the
   caller falls back to the layout outline instead of drawing figures
   on a neighbouring plot. */
export const CORNER_MATCH_M = 2.5;
const centreOf = (pts) => pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
export function cornersOnPlot(doc, toDraw, plotPts) {
  const c = cornersOf(doc, toDraw);
  if (!c.length || !plotPts || plotPts.length < 3) return c;
  const a = centreOf(c);
  const b = centreOf(plotPts);
  const off = Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (off > CORNER_MATCH_M) {
    if (DEBUG_DOCS) {
      // eslint-disable-next-line no-console
      console.warn(`[plotSides] plot ${doc.plotNo}: Firestore corners are ${off.toFixed(1)} m from the drawn plot — using the drawn outline`);
    }
    return [];
  }
  return c;
}

/* ── WHICH FIREBASE ENTRY BELONGS TO A DRAWN PLOT ─────────────────
   By LOCATION first, number second.

   Some entries carry a plotNo that does not match the plot they sit on
   (the entry numbered "53" holds a 7.5 × 18 m, 135 m² plot that is
   somewhere else, while the real plot 53 is 8.38 / 17.12 / 14.57 /
   12.51). Looking up by number alone printed the wrong figures.

   So: the entry whose own corners have their centre INSIDE the drawn
   plot wins. Only if no entry sits on the plot is the number used —
   and then only when that entry has no corners to say otherwise. */
const inPoly = (x, y, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

/* entry centres, worked out once per plotDocs object */
const centreCache = new WeakMap();
function entryCentres(plotDocs, toDraw) {
  let hit = centreCache.get(plotDocs);
  if (hit && hit.toDraw === toDraw) return hit.list;
  const list = [];
  new Set(Object.values(plotDocs || {})).forEach((d) => {
    const c = cornersOf(d, toDraw);
    if (c.length) list.push({ doc: d, centre: centreOf(c) });
  });
  hit = { toDraw, list };
  centreCache.set(plotDocs, hit);
  return list;
}

const mismatchLogged = new Set();

/**
 * The Firebase entry for a drawn plot.
 *   plot   — layout feature ({ name, pts })
 *   toDraw — layout.toDraw(lat, lng)
 */
export function docForPlot(plotDocs, plot, toDraw) {
  if (!plotDocs || !plot) return null;
  const byName = docFor(plotDocs, plot.name);
  if (typeof toDraw !== 'function' || !plot.pts || plot.pts.length < 3) return byName;

  const ring = plot.pts;
  const located = entryCentres(plotDocs, toDraw)
    .filter((e) => inPoly(e.centre[0], e.centre[1], ring));

  if (located.length) {
    /* more than one centre inside (rare): prefer the one with the
       matching number, else the first */
    const pick = located.find((e) => e.doc === byName) || located[0];
    if (pick.doc !== byName && !mismatchLogged.has(String(plot.name))) {
      mismatchLogged.add(String(plot.name));
      // eslint-disable-next-line no-console
      console.warn(`[plotSides] drawn plot ${plot.name}: the Firebase entry on it is plotNo ${pick.doc.plotNo} (plotId ${pick.doc.plotId}) — using that entry`);
    }
    return pick.doc;
  }

  /* nothing sits on this plot: trust the number only if that entry has
     no corners placing it somewhere else */
  if (byName && !cornersOf(byName, toDraw).length) return byName;
  if (byName && !mismatchLogged.has(String(plot.name))) {
    mismatchLogged.add(String(plot.name));
    // eslint-disable-next-line no-console
    console.warn(`[plotSides] drawn plot ${plot.name}: Firebase entry "${byName.plotNo}" sits elsewhere and no entry sits on this plot — no dimensions shown`);
  }
  return null;
}

/* The raw Firebase number for edge i (distance / printed / exact), or
   null. Used to add together pieces of one straight side. */
export function sideValue(sides, i) {
  if (!sides || !sides.length) return null;
  const s = sides[(i + SIDE_OFFSET) % sides.length];
  const v = s && typeof s === 'object' ? (s.distance ?? s.printed ?? s.exact) : s;
  const n = Number(v);
  return v === '' || v == null || !Number.isFinite(n) ? null : n;
}

/* An edge Firebase marks as curved (isCurved: true). */
export function sideCurved(sides, i) {
  if (!sides || !sides.length) return false;
  const s = sides[(i + SIDE_OFFSET) % sides.length];
  return !!(s && typeof s === 'object' && s.isCurved);
}

/* The figure for edge i of a plot, or '' if Firestore has none. */
export function sideFor(sides, i) {
  if (!sides || !sides.length) return '';
  return sideText(sides[(i + SIDE_OFFSET) % sides.length]);
}