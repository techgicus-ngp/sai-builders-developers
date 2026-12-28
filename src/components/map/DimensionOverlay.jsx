
// import React from 'react';
// import { centroid, buildRuns, offsetRun, midOfPolyline } from '../../lib/geometry';
// import { MAPFONT, SELECTED_INK } from '../../theme/tokens';
// import { SQFT } from '../../lib/units';

// /**
//  * The figures that appear around the raised plot: one dimension per
//  * straight side, and the plot's number and area in the middle.
//  *
//  * CORNER-CURVED PLOTS: the curve (fillet) is drawn by the plot shape
//  * only. It gets NO dimension of its own, and each straight side is
//  * measured as if the corner were square, i.e. out to the point where
//  * the two straight sides would meet. So a curved plot reads like a
//  * plain rectangle, with the curve shown inside it.
//  */

// const SCALE = 1.35;
// const CENTRE_SCALE = 1.15;

// /* A run is a curve when it has several segments and its direction
//    turns by more than this between the first and last segment. */
// const CURVE_MIN_TURN_DEG = 8;

// const isCurveRun = (run) => {
//   if (run.segs.length < 2) return false;
//   const f = run.segs[0];
//   const l = run.segs[run.segs.length - 1];
//   const a = Math.atan2(f.p2[1] - f.p1[1], f.p2[0] - f.p1[0]);
//   const b = Math.atan2(l.p2[1] - l.p1[1], l.p2[0] - l.p1[0]);
//   let d = (Math.abs(a - b) * 180) / Math.PI;
//   if (d > 180) d = 360 - d;
//   return d > CURVE_MIN_TURN_DEG;
// };

// // infinite lines through (p1,p2) of two straight runs → their meeting point
// function meet(r1, r2) {
//   const a1 = r1.segs[0].p1;
//   const a2 = r1.segs[r1.segs.length - 1].p2;
//   const b1 = r2.segs[0].p1;
//   const b2 = r2.segs[r2.segs.length - 1].p2;
//   const d1 = [a2[0] - a1[0], a2[1] - a1[1]];
//   const d2 = [b2[0] - b1[0], b2[1] - b1[1]];
//   const den = d1[0] * d2[1] - d1[1] * d2[0];
//   if (Math.abs(den) < 1e-9) return null;   // parallel
//   const t = ((b1[0] - a1[0]) * d2[1] - (b1[1] - a1[1]) * d2[0]) / den;
//   return [a1[0] + t * d1[0], a1[1] + t * d1[1]];
// }

// /* Straight runs only, each stretched to the virtual square corners. */
// const MIN_SIDE = 0.35;        // m: shorter straight bits are slivers, not sides
// const COLLINEAR_DEG = 12;     // runs this close in direction are one side

// const chord = (r) => {
//   const f = r.segs[0].p1;
//   const l = r.segs[r.segs.length - 1].p2;
//   return { dx: l[0] - f[0], dy: l[1] - f[1], len: Math.hypot(l[0] - f[0], l[1] - f[1]) };
// };
// const turnBetween = (r1, r2) => {
//   const a = chord(r1), b = chord(r2);
//   let d = (Math.abs(Math.atan2(a.dy, a.dx) - Math.atan2(b.dy, b.dx)) * 180) / Math.PI;
//   if (d > 180) d = 360 - d;
//   return d;
// };
// const joinRuns = (r1, r2) => ({ ...r1, segs: [...r1.segs, ...r2.segs] });

// /* Straight runs only: curves and slivers dropped, collinear pieces
//    joined into one side (so 1.51 m + 14.56 m becomes one top side). */
// function cleanStraight(runs) {
//   const out = [];
//   let sep = false;          // a curve has been seen since the last kept side
//   let leadingSep = false;
//   runs.forEach((r) => {
//     if (isCurveRun(r)) { sep = true; return; }
//     if (chord(r).len < MIN_SIDE) return;
//     const prev = out[out.length - 1];
//     if (prev && !sep && turnBetween(prev, r) < COLLINEAR_DEG) {
//       out[out.length - 1] = joinRuns(prev, r);
//     } else {
//       if (!out.length) leadingSep = sep;
//       out.push(r);
//     }
//     sep = false;
//   });
//   // the ring closes: last and first may be one side too
//   if (out.length > 2 && !sep && !leadingSep && turnBetween(out[out.length - 1], out[0]) < COLLINEAR_DEG) {
//     out[0] = joinRuns(out.pop(), out[0]);
//   }

//   // pieces lying on the SAME line (even with a curve or sliver between
//   // them) are one side: the top edge and its stub beside the curve
//   const sameLine = (r1, r2) => {
//     if (turnBetween(r1, r2) >= COLLINEAR_DEG) return false;
//     const a = r1.segs[0].p1;
//     const { dx, dy, len } = chord(r1);
//     const p = r2.segs[0].p1;
//     const dist = Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / (len || 1);
//     return dist < 0.4;
//   };
//   for (let i = 0; i < out.length && out.length > 2; ) {
//     const j = (i + 1) % out.length;
//     if (j !== i && sameLine(out[i], out[j])) {
//       // keep the pieces in walking order, ending at the later one
//       out[i] = j === 0 ? joinRuns(out[i], out[0]) : joinRuns(out[i], out[j]);
//       out.splice(j, 1);
//     } else {
//       i++;
//     }
//   }
//   return out;
// }

// function squareSides(runs) {
//   const straight = cleanStraight(runs);
//   const n = straight.length;
//   if (n < 2) return straight;

//   return straight
//     .map((run, i) => {
//     const prev = straight[(i - 1 + n) % n];
//     const next = straight[(i + 1) % n];
//     const first = run.segs[0].p1;
//     const last = run.segs[run.segs.length - 1].p2;
//     const len0 = Math.hypot(last[0] - first[0], last[1] - first[1]);
//     const maxReach = len0 * 3 + 5;   // ignore wild intersections

//     const pick = (other, fallback) => {
//       const m = meet(run, other);
//       if (!m) return fallback;
//       return Math.hypot(m[0] - fallback[0], m[1] - fallback[1]) <= maxReach ? m : fallback;
//     };

//     const p1 = pick(prev, first);
//     const p2 = pick(next, last);
//     return {
//       ...run,
//       segs: [{ ...run.segs[0], p1, p2 }],
//       len: Math.hypot(p2[0] - p1[0], p2[1] - p1[1]),
//     };
//     })
//     .filter((r) => r.len >= MIN_SIDE);   // never print a 0.00 m side
// }

// export default function DimensionOverlay({ plot }) {
//   const c = centroid(plot.pts);
//   const ir = plot.ir || 3;

//   const off = (0.50 + ir * 0.02) * SCALE;
//   const txt = 0.60 * SCALE;
//   const tick = txt * 0.8;
//   const hair = 0.045 * SCALE;

//   const num = Math.min(ir * 0.27, 3.4) * CENTRE_SCALE;
//   const sqm = num * 0.35;
//   const sqftSize = num * 0.55;

//   const runs = squareSides(buildRuns(plot.pts, plot.sides, c));

//   return (
//     <g style={{ pointerEvents: 'none' }}>
//       {runs.map((run, ri) => {
//         const poly = offsetRun(run, off);
//         const first = run.segs[0];
//         const last = run.segs[run.segs.length - 1];
//         const a = poly[0];
//         const b = poly[poly.length - 1];
//         const { p: mid, tan } = midOfPolyline(poly);

//         const t0 = [poly[1][0] - poly[0][0], poly[1][1] - poly[0][1]];
//         const t1 = [b[0] - poly[poly.length - 2][0], b[1] - poly[poly.length - 2][1]];
//         const perp = (t) => {
//           const L = Math.hypot(t[0], t[1]) || 1;
//           return [(-t[1] / L) * tick, (t[0] / L) * tick];
//         };
//         const k0 = perp(t0);
//         const k1 = perp(t1);

//         let deg = (Math.atan2(tan[1], tan[0]) * 180) / Math.PI;
//         if (deg > 90) deg -= 180;
//         if (deg < -90) deg += 180;

//         const mn = [-tan[1], tan[0]];
//         const away = (mn[0] * (mid[0] - c[0]) + mn[1] * (mid[1] - c[1])) > 0 ? 1 : -1;
//         const lx = mid[0] + mn[0] * away * txt * 0.85;
//         const ly = mid[1] + mn[1] * away * txt * 0.85;

//         const d = `M${poly.map((p) => `${p[0]} ${p[1]}`).join('L')}`;

//         return (
//           <g key={`run${ri}`}>
//             <line
//               x1={first.p1[0]} y1={first.p1[1]} x2={a[0]} y2={a[1]}
//               stroke="#FFFFFF" strokeWidth={hair}
//               strokeDasharray={`${hair * 4} ${hair * 3}`} opacity="0.7"
//             />
//             <line
//               x1={last.p2[0]} y1={last.p2[1]} x2={b[0]} y2={b[1]}
//               stroke="#FFFFFF" strokeWidth={hair}
//               strokeDasharray={`${hair * 4} ${hair * 3}`} opacity="0.7"
//             />
//             <path
//               d={d} fill="none" stroke="#FFFFFF" strokeWidth={hair}
//               strokeDasharray={`${hair * 5} ${hair * 3}`} opacity="0.9"
//               strokeLinejoin="round" strokeLinecap="round"
//             />
//             <line
//               x1={a[0] - k0[0]} y1={a[1] - k0[1]} x2={a[0] + k0[0]} y2={a[1] + k0[1]}
//               stroke="#FFFFFF" strokeWidth={hair * 1.4}
//             />
//             <line
//               x1={b[0] - k1[0]} y1={b[1] - k1[1]} x2={b[0] + k1[0]} y2={b[1] + k1[1]}
//               stroke="#FFFFFF" strokeWidth={hair * 1.4}
//             />
//             <text
//               x={lx} y={ly} transform={`rotate(${deg} ${lx} ${ly})`}
//               textAnchor="middle" dy="0.35em"
//               fontFamily={MAPFONT} fontSize={txt} fontWeight="600" fill="#FFFFFF"
//               stroke="#1A1614" strokeWidth={txt * 0.14} strokeOpacity="0.55"
//               paintOrder="stroke"
//             >
//               {run.len.toFixed(2)} m
//             </text>
//           </g>
//         );
//       })}

//       <text
//         x={c[0]} y={c[1] - num * 0.60} textAnchor="middle" dy="0.35em"
//         fontFamily={MAPFONT} fontSize={num} fontWeight="600"
//         letterSpacing={-num * 0.02} fill={SELECTED_INK}
//       >
//         {plot.name}
//       </text>
//       <text
//         x={c[0]} y={c[1] + num * 0.52} textAnchor="middle" dy="0.35em"
//         fontFamily={MAPFONT} fontSize={sqm} fontWeight="500" fill={SELECTED_INK} opacity="0.85"
//       >
//         {plot.area.toFixed(2)} m²
//       </text>
//       <text
//         x={c[0]} y={c[1] + num * 1.12} textAnchor="middle" dy="0.35em"
//         fontFamily={MAPFONT} fontSize={sqftSize} fontWeight="600" fill={SELECTED_INK}
//       >
//         {(plot.area * SQFT).toLocaleString('en-IN', { maximumFractionDigits: 2 })} ft²
//       </text>
//     </g>
//   );
// }




// import React from 'react';
// import { centroid, buildRuns, offsetRun, midOfPolyline } from '../../lib/geometry';
// import { MAPFONT, SELECTED_INK } from '../../theme/tokens';
// import { SQFT } from '../../lib/units';
// import {
//   sideFor, sideValue, sideCurved, cornersOnPlot, rawCorners, bearingDeg, DIM_DECIMALS,
// } from '../../lib/plotSides';

// /* Consecutive edges whose directions differ by less than this are ONE
//    straight side (a neighbour's corner splits it in Firebase, e.g. plot
//    55's bottom = 17.97 + 4.15). They get one figure: the Firebase values
//    added together (22.12), as on the layout drawing. */
// const STRAIGHT_JOIN_DEG = 3;

// /* plots already reported in the console */
// const reportedPlots = new Set();

// /**
//  * The figures around the raised plot, and its number and area in the
//  * middle.
//  *
//  * EVERY NUMBER COMES FROM FIRESTORE. The geometry only decides WHERE a
//  * figure goes, never WHAT it says. A side with no Firestore value gets
//  * no figure; no area in the doc means no area shown.
//  *
//  * TWO WAYS TO PLACE THE SIDES, chosen automatically:
//  *
//  *   EDGE mode — plan.sides has exactly one value per edge of the plot
//  *   outline (sides[i] is the edge pts[i] → pts[i+1]). This is how the
//  *   import saves them, so it is the normal case: one figure per edge,
//  *   in outline order, even where two pieces lie on the same line
//  *   (e.g. 6.268 + 2.515 along one side).
//  *
//  *   RUN mode — any other count. The outline is grouped into straight
//  *   sides (curves dropped, collinear pieces joined) and sides[i] goes
//  *   on straight side i.
//  *
//  * If figures land on the wrong edges, set SIDE_OFFSET / SIDE_REVERSE in
//  * lib/plotSides.js — one change fixes every view.
//  */

// const SCALE = 1.35;
// const CENTRE_SCALE = 1.15;

// /* ── WHERE THE AREA LIVES IN THE PLOT DOC ─────────────────────────
//    The first field that holds a number wins. Put your real field names
//    first; the rest are harmless fallbacks. The console log from
//    plotSides.js prints the doc's keys, so you can see which it is. */
// const AREA_SQM_FIELDS = [
//   'area', 'plan.area', 'plan.areaSqm', 'plan.sqm', 'area', 'areaSqm', 'sqm',
//   'plotArea', 'areaSqMt', 'areaInSqm',
// ];
// const AREA_SQFT_FIELDS = [
//   'areaSqFt', 'plan.areaSqft', 'plan.sqft', 'areaSqft', 'areaSqFt', 'sqft',
//   'plotAreaSqft', 'areaInSqft',
// ];

// const read = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
// const firstNumber = (doc, fields) => {
//   if (!doc) return null;
//   for (const f of fields) {
//     const v = read(doc, f);
//     if (v === '' || v == null) continue;
//     const n = Number(String(v).replace(/,/g, ''));
//     if (Number.isFinite(n) && n > 0) return n;
//   }
//   return null;
// };

// /* ── geometry for EDGE mode ─────────────────────────────────────── */
// function pip(x, y, poly) {
//   let inside = false;
//   for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
//     const xi = poly[i][0], yi = poly[i][1];
//     const xj = poly[j][0], yj = poly[j][1];
//     if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
//   }
//   return inside;
// }

// /* outline without a repeated closing point */
// const ringOf = (pts) => {
//   if (!pts || pts.length < 3) return [];
//   const a = pts[0], b = pts[pts.length - 1];
//   return a[0] === b[0] && a[1] === b[1] ? pts.slice(0, -1) : pts;
// };

// /* ── RUN mode helpers (unchanged placement logic) ───────────────── */
// const CURVE_MIN_TURN_DEG = 8;

// const isCurveRun = (run) => {
//   if (run.segs.length < 2) return false;
//   const f = run.segs[0];
//   const l = run.segs[run.segs.length - 1];
//   const a = Math.atan2(f.p2[1] - f.p1[1], f.p2[0] - f.p1[0]);
//   const b = Math.atan2(l.p2[1] - l.p1[1], l.p2[0] - l.p1[0]);
//   let d = (Math.abs(a - b) * 180) / Math.PI;
//   if (d > 180) d = 360 - d;
//   return d > CURVE_MIN_TURN_DEG;
// };

// function meet(r1, r2) {
//   const a1 = r1.segs[0].p1;
//   const a2 = r1.segs[r1.segs.length - 1].p2;
//   const b1 = r2.segs[0].p1;
//   const b2 = r2.segs[r2.segs.length - 1].p2;
//   const d1 = [a2[0] - a1[0], a2[1] - a1[1]];
//   const d2 = [b2[0] - b1[0], b2[1] - b1[1]];
//   const den = d1[0] * d2[1] - d1[1] * d2[0];
//   if (Math.abs(den) < 1e-9) return null;
//   const t = ((b1[0] - a1[0]) * d2[1] - (b1[1] - a1[1]) * d2[0]) / den;
//   return [a1[0] + t * d1[0], a1[1] + t * d1[1]];
// }

// const MIN_SIDE = 0.35;
// const COLLINEAR_DEG = 12;

// const chord = (r) => {
//   const f = r.segs[0].p1;
//   const l = r.segs[r.segs.length - 1].p2;
//   return { dx: l[0] - f[0], dy: l[1] - f[1], len: Math.hypot(l[0] - f[0], l[1] - f[1]) };
// };
// const turnBetween = (r1, r2) => {
//   const a = chord(r1), b = chord(r2);
//   let d = (Math.abs(Math.atan2(a.dy, a.dx) - Math.atan2(b.dy, b.dx)) * 180) / Math.PI;
//   if (d > 180) d = 360 - d;
//   return d;
// };
// const joinRuns = (r1, r2) => ({ ...r1, segs: [...r1.segs, ...r2.segs] });

// function cleanStraight(runs) {
//   const out = [];
//   let sep = false;
//   let leadingSep = false;
//   runs.forEach((r) => {
//     if (isCurveRun(r)) { sep = true; return; }
//     if (chord(r).len < MIN_SIDE) return;
//     const prev = out[out.length - 1];
//     if (prev && !sep && turnBetween(prev, r) < COLLINEAR_DEG) {
//       out[out.length - 1] = joinRuns(prev, r);
//     } else {
//       if (!out.length) leadingSep = sep;
//       out.push(r);
//     }
//     sep = false;
//   });
//   if (out.length > 2 && !sep && !leadingSep && turnBetween(out[out.length - 1], out[0]) < COLLINEAR_DEG) {
//     out[0] = joinRuns(out.pop(), out[0]);
//   }
//   const sameLine = (r1, r2) => {
//     if (turnBetween(r1, r2) >= COLLINEAR_DEG) return false;
//     const a = r1.segs[0].p1;
//     const { dx, dy, len } = chord(r1);
//     const p = r2.segs[0].p1;
//     const dist = Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / (len || 1);
//     return dist < 0.4;
//   };
//   for (let i = 0; i < out.length && out.length > 2; ) {
//     const j = (i + 1) % out.length;
//     if (j !== i && sameLine(out[i], out[j])) {
//       out[i] = j === 0 ? joinRuns(out[i], out[0]) : joinRuns(out[i], out[j]);
//       out.splice(j, 1);
//     } else {
//       i++;
//     }
//   }
//   return out;
// }

// function squareSides(runs) {
//   const straight = cleanStraight(runs);
//   const n = straight.length;
//   if (n < 2) return straight;
//   return straight
//     .map((run, i) => {
//       const prev = straight[(i - 1 + n) % n];
//       const next = straight[(i + 1) % n];
//       const first = run.segs[0].p1;
//       const last = run.segs[run.segs.length - 1].p2;
//       const len0 = Math.hypot(last[0] - first[0], last[1] - first[1]);
//       const maxReach = len0 * 3 + 5;
//       const pick = (other, fallback) => {
//         const m = meet(run, other);
//         if (!m) return fallback;
//         return Math.hypot(m[0] - fallback[0], m[1] - fallback[1]) <= maxReach ? m : fallback;
//       };
//       const p1 = pick(prev, first);
//       const p2 = pick(next, last);
//       return {
//         ...run,
//         segs: [{ ...run.segs[0], p1, p2 }],
//         len: Math.hypot(p2[0] - p1[0], p2[1] - p1[1]),
//       };
//     })
//     .filter((r) => r.len >= MIN_SIDE);
// }

// /* One dimension: extension lines, dashed dimension line, end ticks and
//    the Firestore figure. p1→p2 is the edge on the plot; a→b the line
//    drawn clear of it; n the outward unit normal. */
// function Dim({
//   k, p1, p2, a, b, n, label, txt, tick, hair,
// }) {
//   const tx = b[0] - a[0], ty = b[1] - a[1];
//   const tl = Math.hypot(tx, ty) || 1;
//   const kx = (-ty / tl) * tick, ky = (tx / tl) * tick;
//   const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
//   const lx = mid[0] + n[0] * txt * 0.85;
//   const ly = mid[1] + n[1] * txt * 0.85;
//   let deg = (Math.atan2(ty, tx) * 180) / Math.PI;
//   if (deg > 90) deg -= 180;
//   if (deg < -90) deg += 180;

//   return (
//     <g key={k}>
//       <line
//         x1={p1[0]} y1={p1[1]} x2={a[0]} y2={a[1]}
//         stroke="#FFFFFF" strokeWidth={hair}
//         strokeDasharray={`${hair * 4} ${hair * 3}`} opacity="0.7"
//       />
//       <line
//         x1={p2[0]} y1={p2[1]} x2={b[0]} y2={b[1]}
//         stroke="#FFFFFF" strokeWidth={hair}
//         strokeDasharray={`${hair * 4} ${hair * 3}`} opacity="0.7"
//       />
//       <line
//         x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]}
//         stroke="#FFFFFF" strokeWidth={hair}
//         strokeDasharray={`${hair * 5} ${hair * 3}`} opacity="0.9"
//         strokeLinecap="round"
//       />
//       <line x1={a[0] - kx} y1={a[1] - ky} x2={a[0] + kx} y2={a[1] + ky} stroke="#FFFFFF" strokeWidth={hair * 1.4} />
//       <line x1={b[0] - kx} y1={b[1] - ky} x2={b[0] + kx} y2={b[1] + ky} stroke="#FFFFFF" strokeWidth={hair * 1.4} />
//       <text
//         x={lx} y={ly} transform={`rotate(${deg} ${lx} ${ly})`}
//         textAnchor="middle" dy="0.35em"
//         fontFamily={MAPFONT} fontSize={txt} fontWeight="600" fill="#FFFFFF"
//         stroke="#1A1614" strokeWidth={txt * 0.14} strokeOpacity="0.55"
//         paintOrder="stroke"
//       >
//         {label} m
//       </text>
//     </g>
//   );
// }

// /**
//  * plot  — layout feature (outline, name): placement only
//  * sides — this plot's Firestore plan.sides (from sidesOf)
//  * doc   — this plot's whole Firestore doc, for the area
//  */
// export default function DimensionOverlay({ plot, sides, doc, toDraw }) {
//   const c = centroid(plot.pts);
//   const ir = plot.ir || 3;

//   const off = (0.50 + ir * 0.02) * SCALE;
//   const txt = 0.60 * SCALE;
//   const tick = txt * 0.8;
//   const hair = 0.045 * SCALE;

//   const num = Math.min(ir * 0.27, 3.4) * CENTRE_SCALE;
//   const sqm = num * 0.35;
//   const sqftSize = num * 0.55;

//   const sideList = sides || [];

//   /* CORNER mode (preferred): the doc's own corners, so sides[i] sits on
//      corners[i] → corners[i+1] exactly as Firestore defines it. Falls
//      back to the layout outline when the doc has no corners. */
//   const fsCorners = cornersOnPlot(doc, toDraw, ringOf(plot.pts));
//   const ring = fsCorners.length ? fsCorners : ringOf(plot.pts);
//   const edgeMode = sideList.length > 0
//     && (fsCorners.length ? true : sideList.length === ring.length);

//   const figures = [];

//   if (edgeMode) {
//     /* EVERY STRAIGHT SIDE OF THE PLOT GETS ONE FIGURE.

//        1. The outline is cut into straight sides: consecutive edges that
//           run the same way (within STRAIGHT_JOIN_DEG, none curved) are
//           one side, e.g. plot 55's bottom 17.97 + 4.15.
//        2. Each Firebase edge is given to a side:
//             - same count as the outline edges: edge i -> outline edge i
//             - otherwise (an extra corner point on a line, or Firebase
//               splitting a side the drawing doesn't): by direction, the
//               edge's bearingDeg against the side's own bearing.
//        3. A side's figure is the SUM of the Firebase values given to it.
//        Nothing is measured; geometry only says which side is which. */
//     const R = ring.length;
//     const ll = fsCorners.length ? rawCorners(doc) : [];
//     const dirOf = (i) => {
//       const p = ring[i], q = ring[(i + 1) % R];
//       return Math.atan2(q[1] - p[1], q[0] - p[0]);
//     };
//     const angGap = (x, y) => {
//       let d = Math.abs(x - y) % 360;
//       if (d > 180) d = 360 - d;
//       return d;
//     };
//     const sameCount = sideList.length === R;
//     const curvedAt = (i) => sameCount && sideCurved(sideList, i);
//     const joins = (i) => {
//       const j = (i + 1) % R;
//       if (curvedAt(i) || curvedAt(j)) return false;
//       return angGap(dirOf(i) * 180 / Math.PI, dirOf(j) * 180 / Math.PI) < STRAIGHT_JOIN_DEG;
//     };

//     /* straight sides as lists of outline edges, never split over the
//        end of the list */
//     let start = 0;
//     for (let i = 0; i < R; i++) { if (!joins((i - 1 + R) % R)) { start = i; break; } }
//     const groups = [];
//     for (let k = 0; k < R; k++) {
//       const i = (start + k) % R;
//       if (k > 0 && joins((i - 1 + R) % R)) groups[groups.length - 1].push(i);
//       else groups.push([i]);
//     }
//     const groupOfEdge = new Map();
//     groups.forEach((g, gi) => g.forEach((i) => groupOfEdge.set(i, gi)));

//     /* Firebase values per side */
//     const vals = groups.map(() => []);
//     const unplaced = [];
//     if (sameCount) {
//       for (let i = 0; i < R; i++) {
//         const v = sideValue(sideList, i);
//         if (v != null) vals[groupOfEdge.get(i)].push(v);
//       }
//     } else {
//       const canBearing = ll.length === R
//         && sideList.some((s) => s && s.bearingDeg != null);
//       const sideBearing = groups.map((g) => (canBearing
//         ? bearingDeg(ll[g[0]], ll[(g[g.length - 1] + 1) % R])
//         : null));
//       sideList.forEach((s, i) => {
//         const v = sideValue(sideList, i);
//         if (v == null) return;
//         if (canBearing && s && s.bearingDeg != null) {
//           let best = -1;
//           let gap = 1e9;
//           sideBearing.forEach((bb, gi) => {
//             const d = angGap(Number(s.bearingDeg), bb);
//             if (d < gap) { gap = d; best = gi; }
//           });
//           if (best >= 0 && gap < 12) { vals[best].push(v); return; }
//         }
//         unplaced.push({ index: i, value: v, bearingDeg: s && s.bearingDeg });
//       });
//     }

//     const missing = [];
//     groups.forEach((g, gi) => {
//       const first = g[0];
//       const last = g[g.length - 1];
//       const p1 = ring[first];
//       const p2 = ring[(last + 1) % R];
//       const v = vals[gi];
//       if (!v.length) { missing.push({ side: gi, fromCorner: first, toCorner: (last + 1) % R }); return; }
//       const label = v.reduce((t, x) => t + x, 0).toFixed(DIM_DECIMALS);

//       const dx = p2[0] - p1[0], dy = p2[1] - p1[1];
//       const len = Math.hypot(dx, dy);
//       if (len < 0.05) return;
//       let nrm = [-dy / len, dx / len];
//       const mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2;
//       if (pip(mx + nrm[0] * 0.05, my + nrm[1] * 0.05, ring)) nrm = [-nrm[0], -nrm[1]];   // point outward
//       const a = [p1[0] + nrm[0] * off, p1[1] + nrm[1] * off];
//       const b = [p2[0] + nrm[0] * off, p2[1] + nrm[1] * off];
//       figures.push(
//         <Dim key={`e${first}`} k={`e${first}`} p1={p1} p2={p2} a={a} b={b} n={nrm}
//           label={label} txt={txt} tick={tick} hair={hair} />,
//       );
//     });

//     /* Says exactly which side has no Firebase value, once per plot. */
//     if ((missing.length || unplaced.length) && !reportedPlots.has(String(plot.name))) {
//       reportedPlots.add(String(plot.name));
//       // eslint-disable-next-line no-console
//       console.warn(`[DimensionOverlay] plot ${plot.name}: ${groups.length} sides, Firebase gave ${sideList.length} edges for ${R} corners.`
//         + (missing.length ? ` Sides with no Firebase value: ${JSON.stringify(missing)}.` : '')
//         + (unplaced.length ? ` Edges that matched no side: ${JSON.stringify(unplaced)}.` : ''));
//     }
//   } else if (sideList.length) {
//     /* grouped straight sides, sides[i] on side i */
//     const runs = squareSides(buildRuns(plot.pts, plot.sides, c));
//     runs.forEach((run, ri) => {
//       const label = sideFor(sideList, ri);
//       if (!label) return;
//       const poly = offsetRun(run, off);
//       const first = run.segs[0];
//       const last = run.segs[run.segs.length - 1];
//       const a = poly[0];
//       const b = poly[poly.length - 1];
//       const { p: mid, tan } = midOfPolyline(poly);
//       const mn = [-tan[1], tan[0]];
//       const away = (mn[0] * (mid[0] - c[0]) + mn[1] * (mid[1] - c[1])) > 0 ? 1 : -1;
//       const L = Math.hypot(mn[0], mn[1]) || 1;
//       const n = [(mn[0] / L) * away, (mn[1] / L) * away];
//       figures.push(
//         <Dim key={`r${ri}`} k={`r${ri}`} p1={first.p1} p2={last.p2} a={a} b={b} n={n}
//           label={label} txt={txt} tick={tick} hair={hair} />,
//       );
//     });
//   }

//   /* Area from Firestore only. Square feet: the doc's own field if it
//      has one, otherwise the doc's square metres converted. */
//   const areaSqm = firstNumber(doc, AREA_SQM_FIELDS);
//   const docSqft = firstNumber(doc, AREA_SQFT_FIELDS);
//   const areaSqft = docSqft != null ? docSqft : (areaSqm != null ? areaSqm * SQFT : null);

//   return (
//     /* data-dims-for: useMapZoom measures this group with the plot, so
//        the close-up fits the figures on screen as well as the plot */
//     <g style={{ pointerEvents: 'none' }} data-dims-for={plot.name}>
//       {figures}

//       <text
//         x={c[0]} y={c[1] - num * 0.60} textAnchor="middle" dy="0.35em"
//         fontFamily={MAPFONT} fontSize={num} fontWeight="600"
//         letterSpacing={-num * 0.02} fill={SELECTED_INK}
//       >
//         {plot.name}
//       </text>
//       {areaSqm != null && (
//         <text
//           x={c[0]} y={c[1] + num * 0.52} textAnchor="middle" dy="0.35em"
//           fontFamily={MAPFONT} fontSize={sqm} fontWeight="500" fill={SELECTED_INK} opacity="0.85"
//         >
//           {areaSqm.toLocaleString('en-IN', { maximumFractionDigits: 3 })} m²
//         </text>
//       )}
//       {areaSqft != null && (
//         <text
//           x={c[0]} y={c[1] + num * 1.12} textAnchor="middle" dy="0.35em"
//           fontFamily={MAPFONT} fontSize={sqftSize} fontWeight="600" fill={SELECTED_INK}
//         >
//           {areaSqft.toLocaleString('en-IN', { maximumFractionDigits: 2 })} ft²
//         </text>
//       )}
//     </g>
//   );
// }














import React from 'react';
import { centroid, buildRuns, offsetRun, midOfPolyline } from '../../lib/geometry';
import { MAPFONT, SELECTED_INK } from '../../theme/tokens';
import { SQFT } from '../../lib/units';
import {
  sideFor, sideValue, sideCurved, cornersOnPlot, rawCorners, bearingDeg, DIM_DECIMALS,
} from '../../lib/plotSides';

/* Consecutive edges whose directions differ by less than this are ONE
   straight side (a neighbour's corner splits it in Firebase, e.g. plot
   55's bottom = 17.97 + 4.15). They get one figure: the Firebase values
   added together (22.12), as on the layout drawing. */
const STRAIGHT_JOIN_DEG = 3;

/* ── ROUNDED CORNERS ──────────────────────────────────────────────
   A curve arrives as many short chords, each turning only a degree or
   two. Comparing each edge with just the next one therefore read the
   top side, the curve and the right side as ONE straight side, and drew
   a single diagonal across the plot. Curve chords are now picked out
   first and kept apart from the straight sides. */
const CURVE_CHORD_MAX = 1.5;   // m: a curve chord is shorter than this
const CURVE_TURN_MIN = 0.5;    // deg: it bends at least this much at one end
const CURVE_TURN_MAX = 45;     // deg: and has no sharp corner at either end
const CURVE_MIN_CHORDS = 3;    // fewer in a row is just a short side

/* true for every outline edge that is part of a curve */
function curveEdges(ring) {
  const R = ring.length;
  const dir = ring.map((p, i) => {
    const q = ring[(i + 1) % R];
    return (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;
  });
  const turn = (i) => {   // at corner i, 0..180
    const d = Math.abs(dir[i] - dir[(i - 1 + R) % R]) % 360;
    return d > 180 ? 360 - d : d;
  };
  const chordLike = ring.map((p, i) => {
    const q = ring[(i + 1) % R];
    const a = turn(i), b = turn((i + 1) % R);
    return Math.hypot(q[0] - p[0], q[1] - p[1]) < CURVE_CHORD_MAX
      && Math.max(a, b) < CURVE_TURN_MAX && Math.max(a, b) > CURVE_TURN_MIN;
  });
  /* keep only chords that sit in a long enough run */
  return chordLike.map((is, i) => {
    if (!is) return false;
    let n = 1;
    for (let k = 1; k < R && chordLike[(i + k) % R]; k++) n++;
    for (let k = 1; k < R && chordLike[(i - k + R) % R]; k++) n++;
    return n >= CURVE_MIN_CHORDS;
  });
}

/* plots already reported in the console */
const reportedPlots = new Set();

/**
 * The figures around the raised plot, and its number and area in the
 * middle.
 *
 * EVERY NUMBER COMES FROM FIRESTORE. The geometry only decides WHERE a
 * figure goes, never WHAT it says. A side with no Firestore value gets
 * no figure; no area in the doc means no area shown.
 *
 * TWO WAYS TO PLACE THE SIDES, chosen automatically:
 *
 *   EDGE mode — plan.sides has exactly one value per edge of the plot
 *   outline (sides[i] is the edge pts[i] → pts[i+1]). This is how the
 *   import saves them, so it is the normal case: one figure per edge,
 *   in outline order, even where two pieces lie on the same line
 *   (e.g. 6.268 + 2.515 along one side).
 *
 *   RUN mode — any other count. The outline is grouped into straight
 *   sides (curves dropped, collinear pieces joined) and sides[i] goes
 *   on straight side i.
 *
 * If figures land on the wrong edges, set SIDE_OFFSET / SIDE_REVERSE in
 * lib/plotSides.js — one change fixes every view.
 */

const SCALE = 1.35;
const CENTRE_SCALE = 1.15;

/* ── WHERE THE AREA LIVES IN THE PLOT DOC ─────────────────────────
   The first field that holds a number wins. Put your real field names
   first; the rest are harmless fallbacks. The console log from
   plotSides.js prints the doc's keys, so you can see which it is. */
const AREA_SQM_FIELDS = [
  'area', 'plan.area', 'plan.areaSqm', 'plan.sqm', 'area', 'areaSqm', 'sqm',
  'plotArea', 'areaSqMt', 'areaInSqm',
];
const AREA_SQFT_FIELDS = [
  'areaSqFt', 'plan.areaSqft', 'plan.sqft', 'areaSqft', 'areaSqFt', 'sqft',
  'plotAreaSqft', 'areaInSqft',
];

const read = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
const firstNumber = (doc, fields) => {
  if (!doc) return null;
  for (const f of fields) {
    const v = read(doc, f);
    if (v === '' || v == null) continue;
    const n = Number(String(v).replace(/,/g, ''));
    if (Number.isFinite(n) && n > 0) return n;
  }
  return null;
};

/* ── geometry for EDGE mode ─────────────────────────────────────── */
function pip(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/* outline without a repeated closing point */
const ringOf = (pts) => {
  if (!pts || pts.length < 3) return [];
  const a = pts[0], b = pts[pts.length - 1];
  return a[0] === b[0] && a[1] === b[1] ? pts.slice(0, -1) : pts;
};

/* ── RUN mode helpers (unchanged placement logic) ───────────────── */
const CURVE_MIN_TURN_DEG = 8;

const isCurveRun = (run) => {
  if (run.segs.length < 2) return false;
  const f = run.segs[0];
  const l = run.segs[run.segs.length - 1];
  const a = Math.atan2(f.p2[1] - f.p1[1], f.p2[0] - f.p1[0]);
  const b = Math.atan2(l.p2[1] - l.p1[1], l.p2[0] - l.p1[0]);
  let d = (Math.abs(a - b) * 180) / Math.PI;
  if (d > 180) d = 360 - d;
  return d > CURVE_MIN_TURN_DEG;
};

function meet(r1, r2) {
  const a1 = r1.segs[0].p1;
  const a2 = r1.segs[r1.segs.length - 1].p2;
  const b1 = r2.segs[0].p1;
  const b2 = r2.segs[r2.segs.length - 1].p2;
  const d1 = [a2[0] - a1[0], a2[1] - a1[1]];
  const d2 = [b2[0] - b1[0], b2[1] - b1[1]];
  const den = d1[0] * d2[1] - d1[1] * d2[0];
  if (Math.abs(den) < 1e-9) return null;
  const t = ((b1[0] - a1[0]) * d2[1] - (b1[1] - a1[1]) * d2[0]) / den;
  return [a1[0] + t * d1[0], a1[1] + t * d1[1]];
}

const MIN_SIDE = 0.35;
const COLLINEAR_DEG = 12;

const chord = (r) => {
  const f = r.segs[0].p1;
  const l = r.segs[r.segs.length - 1].p2;
  return { dx: l[0] - f[0], dy: l[1] - f[1], len: Math.hypot(l[0] - f[0], l[1] - f[1]) };
};
const turnBetween = (r1, r2) => {
  const a = chord(r1), b = chord(r2);
  let d = (Math.abs(Math.atan2(a.dy, a.dx) - Math.atan2(b.dy, b.dx)) * 180) / Math.PI;
  if (d > 180) d = 360 - d;
  return d;
};
const joinRuns = (r1, r2) => ({ ...r1, segs: [...r1.segs, ...r2.segs] });

function cleanStraight(runs) {
  const out = [];
  let sep = false;
  let leadingSep = false;
  runs.forEach((r) => {
    if (isCurveRun(r)) { sep = true; return; }
    if (chord(r).len < MIN_SIDE) return;
    const prev = out[out.length - 1];
    if (prev && !sep && turnBetween(prev, r) < COLLINEAR_DEG) {
      out[out.length - 1] = joinRuns(prev, r);
    } else {
      if (!out.length) leadingSep = sep;
      out.push(r);
    }
    sep = false;
  });
  if (out.length > 2 && !sep && !leadingSep && turnBetween(out[out.length - 1], out[0]) < COLLINEAR_DEG) {
    out[0] = joinRuns(out.pop(), out[0]);
  }
  const sameLine = (r1, r2) => {
    if (turnBetween(r1, r2) >= COLLINEAR_DEG) return false;
    const a = r1.segs[0].p1;
    const { dx, dy, len } = chord(r1);
    const p = r2.segs[0].p1;
    const dist = Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / (len || 1);
    return dist < 0.4;
  };
  for (let i = 0; i < out.length && out.length > 2; ) {
    const j = (i + 1) % out.length;
    if (j !== i && sameLine(out[i], out[j])) {
      out[i] = j === 0 ? joinRuns(out[i], out[0]) : joinRuns(out[i], out[j]);
      out.splice(j, 1);
    } else {
      i++;
    }
  }
  return out;
}

function squareSides(runs) {
  const straight = cleanStraight(runs);
  const n = straight.length;
  if (n < 2) return straight;
  return straight
    .map((run, i) => {
      const prev = straight[(i - 1 + n) % n];
      const next = straight[(i + 1) % n];
      const first = run.segs[0].p1;
      const last = run.segs[run.segs.length - 1].p2;
      const len0 = Math.hypot(last[0] - first[0], last[1] - first[1]);
      const maxReach = len0 * 3 + 5;
      const pick = (other, fallback) => {
        const m = meet(run, other);
        if (!m) return fallback;
        return Math.hypot(m[0] - fallback[0], m[1] - fallback[1]) <= maxReach ? m : fallback;
      };
      const p1 = pick(prev, first);
      const p2 = pick(next, last);
      return {
        ...run,
        segs: [{ ...run.segs[0], p1, p2 }],
        len: Math.hypot(p2[0] - p1[0], p2[1] - p1[1]),
      };
    })
    .filter((r) => r.len >= MIN_SIDE);
}

/* One dimension: extension lines, dashed dimension line, end ticks and
   the Firestore figure. p1→p2 are the ends on the plot; line is the
   polyline drawn clear of it (2 points for a straight side, many for a
   curve); n the outward unit normal at its middle. */
function Dim({
  k, p1, p2, line, n, label, txt, tick, hair,
}) {
  const a = line[0];
  const b = line[line.length - 1];
  const { p: mid, tan } = midOfPolyline(line);
  const tickAt = (p, q) => {   // across the segment p→q
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [(-(q[1] - p[1]) / L) * tick, ((q[0] - p[0]) / L) * tick];
  };
  const ka = tickAt(line[0], line[1]);
  const kb = tickAt(line[line.length - 2], b);
  const lx = mid[0] + n[0] * txt * 0.85;
  const ly = mid[1] + n[1] * txt * 0.85;
  let deg = (Math.atan2(tan[1], tan[0]) * 180) / Math.PI;
  if (deg > 90) deg -= 180;
  if (deg < -90) deg += 180;

  return (
    <g key={k}>
      <line
        x1={p1[0]} y1={p1[1]} x2={a[0]} y2={a[1]}
        stroke="#FFFFFF" strokeWidth={hair}
        strokeDasharray={`${hair * 4} ${hair * 3}`} opacity="0.7"
      />
      <line
        x1={p2[0]} y1={p2[1]} x2={b[0]} y2={b[1]}
        stroke="#FFFFFF" strokeWidth={hair}
        strokeDasharray={`${hair * 4} ${hair * 3}`} opacity="0.7"
      />
      <path
        d={`M${line.map((p) => `${p[0]} ${p[1]}`).join('L')}`}
        fill="none" stroke="#FFFFFF" strokeWidth={hair}
        strokeDasharray={`${hair * 5} ${hair * 3}`} opacity="0.9"
        strokeLinecap="round" strokeLinejoin="round"
      />
      <line x1={a[0] - ka[0]} y1={a[1] - ka[1]} x2={a[0] + ka[0]} y2={a[1] + ka[1]} stroke="#FFFFFF" strokeWidth={hair * 1.4} />
      <line x1={b[0] - kb[0]} y1={b[1] - kb[1]} x2={b[0] + kb[0]} y2={b[1] + kb[1]} stroke="#FFFFFF" strokeWidth={hair * 1.4} />
      <text
        x={lx} y={ly} transform={`rotate(${deg} ${lx} ${ly})`}
        textAnchor="middle" dy="0.35em"
        fontFamily={MAPFONT} fontSize={txt} fontWeight="600" fill="#FFFFFF"
        stroke="#1A1614" strokeWidth={txt * 0.14} strokeOpacity="0.55"
        paintOrder="stroke"
      >
        {label} m
      </text>
    </g>
  );
}

/**
 * plot  — layout feature (outline, name): placement only
 * sides — this plot's Firestore plan.sides (from sidesOf)
 * doc   — this plot's whole Firestore doc, for the area
 */
export default function DimensionOverlay({ plot, sides, doc, toDraw }) {
  const c = centroid(plot.pts);
  const ir = plot.ir || 3;

  const off = (0.50 + ir * 0.02) * SCALE;
  const txt = 0.60 * SCALE;
  const tick = txt * 0.8;
  const hair = 0.045 * SCALE;

  const num = Math.min(ir * 0.27, 3.4) * CENTRE_SCALE;
  const sqm = num * 0.35;
  const sqftSize = num * 0.55;

  const sideList = sides || [];

  /* CORNER mode (preferred): the doc's own corners, so sides[i] sits on
     corners[i] → corners[i+1] exactly as Firestore defines it. Falls
     back to the layout outline when the doc has no corners. */
  const fsCorners = cornersOnPlot(doc, toDraw, ringOf(plot.pts));
  const ring = fsCorners.length ? fsCorners : ringOf(plot.pts);
  const edgeMode = sideList.length > 0
    && (fsCorners.length ? true : sideList.length === ring.length);

  const figures = [];

  if (edgeMode) {
    /* EVERY STRAIGHT SIDE OF THE PLOT GETS ONE FIGURE.

       1. The outline is cut into sides: consecutive edges that run the
          same way (within STRAIGHT_JOIN_DEG) are one straight side,
          e.g. plot 55's bottom 17.97 + 4.15. A rounded corner is a
          side of its own, with its figure written along the curve.
       2. Each Firebase edge is given to a side:
            - same count as the outline edges: edge i -> outline edge i
            - otherwise (an extra corner point on a line, or Firebase
              splitting a side the drawing doesn't): by direction, the
              edge's bearingDeg against the side's own bearing.
       3. A side's figure is the SUM of the Firebase values given to it.
       Nothing is measured; geometry only says which side is which. */
    const R = ring.length;
    const ll = fsCorners.length ? rawCorners(doc) : [];
    const dirOf = (i) => {
      const p = ring[i], q = ring[(i + 1) % R];
      return Math.atan2(q[1] - p[1], q[0] - p[0]);
    };
    const angGap = (x, y) => {
      let d = Math.abs(x - y) % 360;
      if (d > 180) d = 360 - d;
      return d;
    };
    const sameCount = sideList.length === R;
    const onCurve = curveEdges(ring);
    const curvedAt = (i) => onCurve[i] || (sameCount && sideCurved(sideList, i));
    const joins = (i) => {
      const j = (i + 1) % R;
      if (curvedAt(i) !== curvedAt(j)) return false;
      const gap = angGap(dirOf(i) * 180 / Math.PI, dirOf(j) * 180 / Math.PI);
      /* the chords of one curve stay together */
      if (curvedAt(i)) return onCurve[i] && onCurve[j] && gap < CURVE_TURN_MAX;
      return gap < STRAIGHT_JOIN_DEG;
    };

    /* straight sides as lists of outline edges, never split over the
       end of the list */
    let start = 0;
    for (let i = 0; i < R; i++) { if (!joins((i - 1 + R) % R)) { start = i; break; } }
    const groups = [];
    for (let k = 0; k < R; k++) {
      const i = (start + k) % R;
      if (k > 0 && joins((i - 1 + R) % R)) groups[groups.length - 1].push(i);
      else groups.push([i]);
    }
    const groupOfEdge = new Map();
    groups.forEach((g, gi) => g.forEach((i) => groupOfEdge.set(i, gi)));

    /* Firebase values per side */
    const vals = groups.map(() => []);
    const unplaced = [];
    if (sameCount) {
      for (let i = 0; i < R; i++) {
        const v = sideValue(sideList, i);
        if (v != null) vals[groupOfEdge.get(i)].push(v);
      }
    } else {
      const canBearing = ll.length === R
        && sideList.some((s) => s && s.bearingDeg != null);
      const sideBearing = groups.map((g) => (canBearing
        ? bearingDeg(ll[g[0]], ll[(g[g.length - 1] + 1) % R])
        : null));
      sideList.forEach((s, i) => {
        const v = sideValue(sideList, i);
        if (v == null) return;
        if (canBearing && s && s.bearingDeg != null) {
          /* a curved edge goes to a curve, a straight one to a straight
             side; the nearest bearing decides which */
          const nearest = (curved) => {
            let best = -1;
            let gap = 1e9;
            sideBearing.forEach((bb, gi) => {
              if (curvedAt(groups[gi][0]) !== curved) return;
              const d = angGap(Number(s.bearingDeg), bb);
              if (d < gap) { gap = d; best = gi; }
            });
            return { best, gap };
          };
          if (s.isCurved) {
            const c1 = nearest(true);
            if (c1.best >= 0) { vals[c1.best].push(v); return; }
          }
          const st = nearest(false);
          if (st.best >= 0 && st.gap < 12) { vals[st.best].push(v); return; }
          /* a curve Firebase didn't mark as curved */
          const cv = nearest(true);
          if (cv.best >= 0 && cv.gap < 25) { vals[cv.best].push(v); return; }
        }
        unplaced.push({ index: i, value: v, bearingDeg: s && s.bearingDeg });
      });
    }

    const missing = [];
    groups.forEach((g, gi) => {
      const first = g[0];
      const last = g[g.length - 1];
      const p1 = ring[first];
      const p2 = ring[(last + 1) % R];
      const v = vals[gi];
      if (!v.length) { missing.push({ side: gi, fromCorner: first, toCorner: (last + 1) % R }); return; }
      const label = v.reduce((t, x) => t + x, 0).toFixed(DIM_DECIMALS);

      /* the side's points, and each edge's normal turned outward */
      const pts = [p1, ...g.map((i) => ring[(i + 1) % R])];
      const outward = (s, e) => {
        const dx = e[0] - s[0], dy = e[1] - s[1];
        const len = Math.hypot(dx, dy) || 1;
        const m = [-dy / len, dx / len];
        const mx = (s[0] + e[0]) / 2, my = (s[1] + e[1]) / 2;
        return pip(mx + m[0] * 0.05, my + m[1] * 0.05, ring) ? [-m[0], -m[1]] : m;
      };

      let line;
      let nrm;
      if (curvedAt(first)) {
        line = offsetRun({ poly: pts, nrm: g.map((_, k) => outward(pts[k], pts[k + 1])) }, off);
        const { tan } = midOfPolyline(line);
        const mid = midOfPolyline(pts).p;
        nrm = [-tan[1], tan[0]];
        if (nrm[0] * (mid[0] - c[0]) + nrm[1] * (mid[1] - c[1]) < 0) nrm = [-nrm[0], -nrm[1]];
      } else {
        if (Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) < 0.05) return;
        nrm = outward(p1, p2);
        line = [p1, p2].map((p) => [p[0] + nrm[0] * off, p[1] + nrm[1] * off]);
      }
      figures.push(
        <Dim key={`e${first}`} k={`e${first}`} p1={p1} p2={p2} line={line} n={nrm}
          label={label} txt={txt} tick={tick} hair={hair} />,
      );
    });

    /* Says exactly which side has no Firebase value, once per plot. */
    if ((missing.length || unplaced.length) && !reportedPlots.has(String(plot.name))) {
      reportedPlots.add(String(plot.name));
      // eslint-disable-next-line no-console
      console.warn(`[DimensionOverlay] plot ${plot.name}: ${groups.length} sides, Firebase gave ${sideList.length} edges for ${R} corners.`
        + (missing.length ? ` Sides with no Firebase value: ${JSON.stringify(missing)}.` : '')
        + (unplaced.length ? ` Edges that matched no side: ${JSON.stringify(unplaced)}.` : ''));
    }
  } else if (sideList.length) {
    /* grouped straight sides, sides[i] on side i */
    const runs = squareSides(buildRuns(plot.pts, plot.sides, c));
    runs.forEach((run, ri) => {
      const label = sideFor(sideList, ri);
      if (!label) return;
      const poly = offsetRun(run, off);
      const first = run.segs[0];
      const last = run.segs[run.segs.length - 1];
      const { p: mid, tan } = midOfPolyline(poly);
      const mn = [-tan[1], tan[0]];
      const away = (mn[0] * (mid[0] - c[0]) + mn[1] * (mid[1] - c[1])) > 0 ? 1 : -1;
      const L = Math.hypot(mn[0], mn[1]) || 1;
      const n = [(mn[0] / L) * away, (mn[1] / L) * away];
      figures.push(
        <Dim key={`r${ri}`} k={`r${ri}`} p1={first.p1} p2={last.p2} line={poly} n={n}
          label={label} txt={txt} tick={tick} hair={hair} />,
      );
    });
  }

  /* Area from Firestore only. Square feet: the doc's own field if it
     has one, otherwise the doc's square metres converted. */
  const areaSqm = firstNumber(doc, AREA_SQM_FIELDS);
  const docSqft = firstNumber(doc, AREA_SQFT_FIELDS);
  const areaSqft = docSqft != null ? docSqft : (areaSqm != null ? areaSqm * SQFT : null);

  return (
    /* data-dims-for: useMapZoom measures this group with the plot, so
       the close-up fits the figures on screen as well as the plot */
    <g style={{ pointerEvents: 'none' }} data-dims-for={plot.name}>
      {figures}

      <text
        x={c[0]} y={c[1] - num * 0.60} textAnchor="middle" dy="0.35em"
        fontFamily={MAPFONT} fontSize={num} fontWeight="600"
        letterSpacing={-num * 0.02} fill={SELECTED_INK}
      >
        {plot.name}
      </text>
      {areaSqm != null && (
        <text
          x={c[0]} y={c[1] + num * 0.52} textAnchor="middle" dy="0.35em"
          fontFamily={MAPFONT} fontSize={sqm} fontWeight="500" fill={SELECTED_INK} opacity="0.85"
        >
          {areaSqm.toLocaleString('en-IN', { maximumFractionDigits: 3 })} m²
        </text>
      )}
      {areaSqft != null && (
        <text
          x={c[0]} y={c[1] + num * 1.12} textAnchor="middle" dy="0.35em"
          fontFamily={MAPFONT} fontSize={sqftSize} fontWeight="600" fill={SELECTED_INK}
        >
          {areaSqft.toLocaleString('en-IN', { maximumFractionDigits: 2 })} ft²
        </text>
      )}
    </g>
  );
}