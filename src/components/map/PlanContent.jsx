




// import React, { useMemo } from 'react';
// import { pathWithHoles } from '../../lib/geometry';
// import { curvedPlotPath } from '../../lib/plotCurves.js';
// import { fittedNumberSize } from '../../lib/labels';
// import { STATUS, statusKeyOf } from '../../theme/status';
// import {
//   DIM_EDGE, DIM_FILL, DIM_INK,
//   KIND, MAPFONT, MONO, SANS, PLOT_STROKE, SEL_STROKE, SOCKET_FILL,
// } from '../../theme/tokens';
// import space1 from "../../assets/space.png"   // check filename: maybe "space1.jpeg"?
// import nala from "../../assets/nala.png"   // check filename: maybe "space1.jpeg"?


// /* EVERY plot on the layout, off-white. Change this one constant to
//    recolour the whole layout. Sale colours are the only other colour. */
// const PLAIN_FILL = '#F1ECE2';

// /* ── OPEN-SPACE IMAGES ─────────────────────────────────────────────── */
// const OPEN_KIND = 'open_space';

// const OPEN_IMAGES = [
//   space1,   // OPEN SPACE 1
//   nala,   // OPEN SPACE 2
 
// ];

// const OPEN_IMAGE_BY_NAME = {
//   'OPEN SPACE': space1,
//   'OPEN SPACE 2': space1,
//   'OPEN SPACE 3': space1,
//   'AMENITY SPACE': space1,
//  'Nalha Chanelised': nala,
// };

// /* Any feature whose label contains one of these words is treated as a
//    space too (it only gets an image if one is given for it). */
// const EXTRA_SPACE_WORDS = /nmrda/i;

// /* Spaces listed here use the picture's proportions (width ÷ height). */
// const IMAGE_RATIO = {
//   'OPEN SPACE 1': 3200 / 1370,
// };

// /* Spaces listed here are COVERED completely (picture spread over the
//    full extent, clipped to the outline).
//      true  → cover the whole open space
//      false → largest undistorted rectangle inside */
// const COVER_SPACE = {
//   'OPEN SPACE 1': true,
// };

// /* Force the picture's angle in degrees (0 = upright). */
// const LOCK_ANGLE = {
//   // 'OPEN SPACE 1': 0,
// };

// /* Nudge the final angle by a few degrees. */
// const ROTATION_ADJUST = {
//   'OPEN SPACE 1': 0,
// };

// /* Used only for spaces NOT listed in IMAGE_RATIO (they fill the shape). */
// const TILT_ADJUST = {
//   'OPEN SPACE 2': 0,
//   'OPEN SPACE 3': 0,
// };

// const MIN_IMAGE_AREA = 100;   // m² — spaces smaller than this get no image

// const DEBUG_SPACES = false;   // true → list every non-plot feature in the console

// /* ── geometry helpers ───────────────────────────────────────────────── */

// // point-in-polygon (ray casting)
// function pip(x, y, poly) {
//   let inside = false;
//   for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
//     const xi = poly[i][0], yi = poly[i][1];
//     const xj = poly[j][0], yj = poly[j][1];
//     if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
//   }
//   return inside;
// }

// // does a w×h rectangle centred on (cx,cy), turned by (c,s), sit fully inside the polygon?
// function rectFits(poly, cx, cy, w, h, c, s) {
//   const S = 5;   // was 8
//   for (let k = 0; k <= S; k++) {
//     const t = k / S;
//     const pts = [
//       [-w / 2 + t * w, -h / 2],
//       [-w / 2 + t * w, h / 2],
//       [-w / 2, -h / 2 + t * h],
//       [w / 2, -h / 2 + t * h],
//     ];
//     for (const [lx, ly] of pts) {
//       if (!pip(cx + lx * c - ly * s, cy + lx * s + ly * c, poly)) return false;
//     }
//   }
//   // no corner of the polygon may poke into the rectangle
//   for (const p of poly) {
//     const dx = p[0] - cx, dy = p[1] - cy;
//     const lx = dx * c + dy * s;
//     const ly = -dx * s + dy * c;
//     if (Math.abs(lx) < w / 2 && Math.abs(ly) < h / 2) return false;
//   }
//   return true;
// }

// /* Largest rectangle of a given width÷height that fits fully inside the
//    polygon. Tries the directions of the longest edges (and their
//    perpendiculars), so the picture lines up with the open space. */
// function bestRect(pts, ratio, lockDeg) {
//   const xs = pts.map((p) => p[0]);
//   const ys = pts.map((p) => p[1]);
//   const minX = Math.min(...xs), maxX = Math.max(...xs);
//   const minY = Math.min(...ys), maxY = Math.max(...ys);
//   const bw = maxX - minX, bh = maxY - minY;

//   let thetas;
//   if (lockDeg != null) {
//     thetas = [(lockDeg * Math.PI) / 180];
//   } else {
//     const edges = [];
//     for (let i = 0; i < pts.length; i++) {
//       const a = pts[i], b = pts[(i + 1) % pts.length];
//       let deg = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
//       deg = ((deg % 180) + 180) % 180;
//       edges.push({ len: Math.hypot(b[0] - a[0], b[1] - a[1]), deg });
//     }
//     edges.sort((p, q) => q.len - p.len);
//     const degs = [];
//     for (const e of edges) {
//       if (degs.length >= 3) break;
//       if (!degs.some((d) => Math.abs((((d - e.deg + 90) % 180) + 180) % 180 - 90) < 2)) degs.push(e.deg);
//     }
//     thetas = degs.flatMap((d) => [d, d + 90]).map((d) => (d * Math.PI) / 180);
//   }

//   const G = 9;   // was 14
//   let best = { w: 0 };
//   for (const th of thetas) {
//     const c = Math.cos(th), s = Math.sin(th);
//     for (let gi = 0; gi < G; gi++) {
//       for (let gj = 0; gj < G; gj++) {
//         const cx = minX + ((gi + 0.5) / G) * bw;
//         const cy = minY + ((gj + 0.5) / G) * bh;
//         if (!pip(cx, cy, pts)) continue;
//         // skip centres that cannot beat the best so far
//         if (best.w && !rectFits(pts, cx, cy, best.w * 1.01, (best.w * 1.01) / ratio, c, s)) continue;
//         let lo = best.w || 0;
//         let hi = Math.max(bw, bh) * 1.2;
//         for (let it = 0; it < 8; it++) {   // was 10
//           const mid = (lo + hi) / 2;
//           if (rectFits(pts, cx, cy, mid, mid / ratio, c, s)) lo = mid; else hi = mid;
//         }
//         if (lo > best.w) best = { w: lo, cx, cy, th };
//       }
//     }
//   }
//   if (!best.w) return null;

//   const w = best.w * 0.985;   // a hair smaller so the edge never touches the outline
//   let deg = (best.th * 180) / Math.PI;
//   while (deg > 90) deg -= 180;
//   while (deg <= -90) deg += 180;
//   return { cx: best.cx, cy: best.cy, w, h: w / ratio, deg };
// }

// /* The rectangle, turned by `deg`, that covers the WHOLE polygon. */
// function coverRect(pts, deg) {
//   const rad = (deg * Math.PI) / 180;
//   const c = Math.cos(rad), s = Math.sin(rad);
//   let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
//   for (const p of pts) {
//     const lx = p[0] * c + p[1] * s;
//     const ly = -p[0] * s + p[1] * c;
//     if (lx < minX) minX = lx;
//     if (lx > maxX) maxX = lx;
//     if (ly < minY) minY = ly;
//     if (ly > maxY) maxY = ly;
//   }
//   const mx = (minX + maxX) / 2;
//   const my = (minY + maxY) / 2;
//   return {
//     cx: mx * c - my * s,
//     cy: mx * s + my * c,
//     w: maxX - minX,
//     h: maxY - minY,
//     deg,
//   };
// }

// /* Smallest tilted rectangle that covers the polygon (spaces that fill
//    their shape). */
// function orientedBox(pts) {
//   let best = null;
//   for (let i = 0; i < pts.length; i++) {
//     const a = pts[i];
//     const b = pts[(i + 1) % pts.length];
//     const th = Math.atan2(b[1] - a[1], b[0] - a[0]);
//     const c = Math.cos(-th), s = Math.sin(-th);

//     let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
//     for (const p of pts) {
//       const rx = p[0] * c - p[1] * s;
//       const ry = p[0] * s + p[1] * c;
//       if (rx < minX) minX = rx;
//       if (rx > maxX) maxX = rx;
//       if (ry < minY) minY = ry;
//       if (ry > maxY) maxY = ry;
//     }
//     const w = maxX - minX, h = maxY - minY;
//     if (!best || w * h < best.area) best = { area: w * h, th, w, h, minX, minY };
//   }

//   const mx = best.minX + best.w / 2;
//   const my = best.minY + best.h / 2;
//   const c = Math.cos(best.th), s = Math.sin(best.th);
//   const cx = mx * c - my * s;
//   const cy = mx * s + my * c;

//   let deg = (best.th * 180) / Math.PI;
//   const w = best.w, h = best.h;
//   while (deg > 90) deg -= 180;
//   while (deg <= -90) deg += 180;

//   return { cx, cy, w, h, deg };
// }

// const labelOf = (f) => `${f.title || ''} ${f.name || ''}`.trim();

// // is this feature one that should get an image?
// const isSpace = (f) =>
//   f.kind !== 'plot' &&
//   f.kind !== 'road' &&
//   (f.kind === OPEN_KIND ||
//     /open\s*space/i.test(labelOf(f)) ||
//     EXTRA_SPACE_WORDS.test(labelOf(f)));

// // "OPEN SPACE 2" → 2. Spaces with no number (like the NMRDA land) go last.
// const numOf = (f) => {
//   const m = labelOf(f).match(/\d+/);
//   return m ? parseInt(m[0], 10) : 999;
// };

// /* EVERY road name is drawn at this one size (metres on the ground) and in
//    the same font, whatever the road's width — a 9 m road and a 12 m road
//    read the same. Raise or lower this one number to resize them all. */
// const ROAD_FONT_SIZE = 2.2;
// const SPACE_FONT_SCALE = 0.7;
// /* One reading of a plot's status, shared by the shape and its number:
//    they have to agree, or a plot ends up with dark ink on a red fill.
//    `status` is undefined for the first frames, so it is guarded. */
// const stateOf = (status, name) => STATUS[statusKeyOf((status || {})[name])];

// /* ── single plot / feature shape: re-renders only if its own props change ── */
// const Shape = React.memo(function Shape({
//   d, plotName, fill, stroke, strokeWidth, fillOpacity, strokeOpacity, opacity,
// }) {
//   return (
//     <path
//       data-plot={plotName}
//       d={d}
//       fill={fill}
//       fillRule="evenodd"
//       stroke={stroke}
//       strokeWidth={strokeWidth}
//       fillOpacity={fillOpacity}
//       strokeOpacity={strokeOpacity}
//       opacity={opacity}
//       style={{ cursor: plotName ? 'pointer' : 'default' }}
//     />
//   );
// });

// /* ── open-space pictures: depend only on layout + showImages ── */
// const ImagesLayer = React.memo(function ImagesLayer({ spaces }) {
//   return spaces.map((s) => {
//     const clipId = `os-clip-${s.id}`;

//     // largest undistorted rectangle inside the shape (no clip)
//     if (s.mode === 'fit') {
//       const p = s.p;
//       return (
//         <image
//           key={`img${s.id}`}
//           href={s.src}
//           x={p.cx - p.w / 2}
//           y={p.cy - p.h / 2}
//           width={p.w}
//           height={p.h}
//           preserveAspectRatio="none"
//           transform={`rotate(${p.deg} ${p.cx} ${p.cy})`}
//           style={{ pointerEvents: 'none' }}
//         />
//       );
//     }

//     // 'cover' = spread over the whole space, 'fill' = fill the shape; both clipped
//     const isCover = s.mode === 'cover';
//     const r = isCover ? s.r : s.box;
//     const tilt = isCover ? r.deg : s.tilt;

//     return (
//       <g key={`img${s.id}`} style={{ pointerEvents: 'none' }}>
//         <defs>
//           <clipPath id={clipId}>
//             <path d={s.d} clipRule="evenodd" />
//           </clipPath>
//         </defs>
//         <g clipPath={`url(#${clipId})`}>
//           <image
//             href={s.src}
//             x={r.cx - r.w / 2}
//             y={r.cy - r.h / 2}
//             width={r.w}
//             height={r.h}
//             preserveAspectRatio={isCover ? 'none' : 'xMidYMid slice'}
//             transform={`rotate(${tilt} ${r.cx} ${r.cy})`}
//             opacity={isCover ? undefined : 0.95}
//           />
//         </g>
//       </g>
//     );
//   });
// });

// /* ── plot numbers: sizes are precomputed per layout ── */
// const NumbersLayer = React.memo(function NumbersLayer({
//   plots, sizes, selected, matches, status, showStatus,
// }) {
//   return plots.map((f, i) => {
//     if (f.name === selected) return null;
//     const size = sizes[i];
//     if (size < 0.85) return null;   // smaller than this is a smudge, not a number
//     const dim = matches && !matches.has(f.name);
//     /* Dark ink vanishes on the red and blue fills, so the number takes
//        whatever the status says is legible on it — and stays dark on an
//        off-white plot, which has no status to ask. */
//     const st = showStatus ? stateOf(status, f.name) : null;
//     const ink = (st && st.fill && st.ink) || '#1A1208';
//     return (
//       <text
//         key={`n${f.i}`} x={f.lp[0]} y={f.lp[1]} textAnchor="middle" dy="0.35em"
//         fontFamily={MAPFONT} fontSize={size} fontWeight="600" fill={ink}
//         fillOpacity={dim ? DIM_INK : 1}
//         style={{ pointerEvents: 'none' }}
//       >
//         {f.name}
//       </text>
//     );
//   });
// });

// /* ── road / space / amenity names: depend only on layout ──
//    A road polygon is long and thin, so its longest edge is the direction
//    the name should run, like "9 MT. WIDE ROAD" on the CAD sheet.

//    A SPACE (open space, amenity, …) gets its name placed INSIDE its own
//    outline. The old placement used the feature's label point, which on a
//    V- or L-shaped open space can fall in the notch, outside the shape.
//    Now the largest rectangle that fits wholly inside the outline is found
//    (bestRect, the same search the pictures use), the name and the area
//    are centred in it, turned with it, and sized so both lines fit.

//    The name and its area share ONE font size. */
// const SPACE_CHAR_W = 0.68;     // average glyph width, in em, incl. letter spacing
// const SPACE_LETTER_SP = 0.06;  // letter spacing, in em
// const SPACE_LINE_GAP = 1.25;   // distance between the two lines, in em
// const SPACE_MARGIN = 0.86;     // share of the box the text may use

// const areaText = (f) => (f.area > 200 ? `${Math.round(f.area).toLocaleString('en-IN')} m²` : '');

// /* Where a space's name goes: centre, angle and font size, all inside it. */
// function placeSpaceLabel(f, label) {
//   const area = areaText(f);
//   const chars = Math.max(label.length, area.length, 1);
//   const lines = area ? 2 : 1;
//   /* the text block's shape, in em: as wide as its longest line, as tall
//      as its lines — the rectangle searched for has these proportions */
//   const wEm = chars * SPACE_CHAR_W;
//   const hEm = 1 + (lines - 1) * SPACE_LINE_GAP + 0.4;
//   const box = f.pts && f.pts.length > 2 ? bestRect(f.pts, wEm / hEm) : null;
//   const cap = Math.min(Math.max(f.ir * 0.9, 1.2), 3.8) * SPACE_FONT_SCALE;
//   if (!box) {
//     return { x: f.lp[0], y: f.lp[1], angle: f.angle, size: cap, area };
//   }
//   const fit = Math.min((box.w * SPACE_MARGIN) / wEm, (box.h * SPACE_MARGIN) / hEm);
//   return {
//     x: box.cx, y: box.cy, angle: box.deg, size: Math.min(fit, cap), area,
//   };
// }

// const FeatureLabels = React.memo(function FeatureLabels({ features }) {
//   /* placements depend only on the layout: computed once, not per render */
//   const spots = useMemo(() => {
//     const m = new Map();
//     features.forEach((f) => {
//       if (f.kind === 'plot' || f.kind === 'road') return;
//       const label = (f.title || f.name || '').trim();
//       if (label) m.set(f.i, placeSpaceLabel(f, label));
//     });
//     return m;
//   }, [features]);

//   return features.map((f) => {
//     if (f.kind === 'plot') return null;
//     const label = (f.title || f.name || '').trim();
//     if (!label) return null;

//     const ink = KIND[f.kind].ink;
//     const isRoad = f.kind === 'road';

//     if (isRoad) {
//       const size = ROAD_FONT_SIZE;
//       const [x, y] = f.lp;
//       return (
//         <g
//           key={`l${f.i}`} style={{ pointerEvents: 'none' }} paintOrder="stroke"
//           stroke="rgba(0,0,0,0.45)" strokeWidth={size * 0.028}
//           transform={`rotate(${f.angle} ${x} ${y})`}
//         >
//           <text
//             x={x} y={y} textAnchor="middle" dy="0.35em"
//             fontFamily={MAPFONT} fontSize={size} fill={ink} fontWeight="600"
//           >
//             {label}
//           </text>
//         </g>
//       );
//     }

//     const sp = spots.get(f.i);
//     if (!sp || sp.size < 0.6) return null;   // too small to read: draw nothing
//     const { x, y, angle, size, area } = sp;
//     const half = area ? (SPACE_LINE_GAP * size) / 2 : 0;

//     return (
//       <g
//         key={`l${f.i}`} style={{ pointerEvents: 'none' }} paintOrder="stroke"
//         stroke="rgba(0,0,0,0.45)" strokeWidth={size * 0.028}
//         transform={`rotate(${angle} ${x} ${y})`}
//       >
//         <text
//           x={x} y={y - half} textAnchor="middle" dy="0.35em"
//           fontFamily={SANS} fontSize={size} letterSpacing={size * SPACE_LETTER_SP}
//           fill={ink} fontWeight="600"
//         >
//           {label}
//         </text>
//         {area && (
//           <text
//             x={x} y={y + half} textAnchor="middle" dy="0.35em"
//             fontFamily={SANS} fontSize={size} letterSpacing={size * SPACE_LETTER_SP}
//             fill={ink} fontWeight="600"
//           >
//             {area}
//           </text>
//         )}
//       </g>
//     );
//   });
// });

// /* ── THE LAYOUT BOUNDARY ─────────────────────────────────────────────
//    Outer edge of the whole site (`layoutBoundary`), already a ring of
//    [x, y] points in drawing-space metres. Draws nothing when absent.
//    Filled in the exact road colour, no stroke, and drawn FIRST so it
//    sits under the whole layout as a backdrop. */
// export default function PlanContent({
//   layout, selected, matches, status, showNumbers, showStatus, hover, setHover, onPick,
//   showImages = true,   // set false to hide open-space images
//   plotDetails = {},    // from usePlotDetails(): { [plotName]: { curve, sides, netArea, … } }
// }) {
//   /* ── everything below depends only on `layout`, so it runs once ── */
//   const boundaryD = useMemo(() => {
//     const b = layout.layoutBoundary;
//     return b && b.length > 2 ? pathWithHoles(b) : null;
//   }, [layout]);

//   /* Plots whose Firestore doc has curve.type === 'corner' get that corner
//      drawn as a true arc of the stored radius (4.50 m on most corner plots,
//      7.12 m on plot 1). Everything else keeps its CAD outline. */
//   const pathById = useMemo(() => {
//     const m = {};
//     layout.features.forEach((f) => {
//       const det = f.kind === 'plot' ? plotDetails[f.name] : null;
//       m[f.i] = (det && curvedPlotPath(f.pts, f.holes, det.curve)) || pathWithHoles(f.pts, f.holes);
//     });
//     return m;
//   }, [layout, plotDetails]);

//   const numberSizes = useMemo(
//     () => layout.plots.map((f) => fittedNumberSize(f, 3.2)),
//     [layout]
//   );

//   const spaces = useMemo(() => {
//     const list = layout.features.filter(isSpace).sort((a, b) => numOf(a) - numOf(b));

//     if (DEBUG_SPACES) {
//       console.log(
//         'non-plot features [kind, label, area]:',
//         layout.features.filter((f) => f.kind !== 'plot').map((f) => [f.kind, labelOf(f), f.area])
//       );
//       console.log('spaces that get an image:', list.map(labelOf));
//     }

//     return list
//       .map((f, idx) => {
//         if (f.area != null && f.area < MIN_IMAGE_AREA) return null;

//         const nameKey = (f.title || f.name || '').trim();
//         const isNmrda = EXTRA_SPACE_WORDS.test(labelOf(f));
//         const src =
//           f.image ||
//           OPEN_IMAGE_BY_NAME[nameKey] ||
//           (isNmrda ? null : OPEN_IMAGES[idx % OPEN_IMAGES.length]);

//         // no picture for this space (e.g. the NMRDA land): draw nothing
//         if (!src) return null;

//         const base = { id: f.i, src, d: pathById[f.i] };

//         // picture placed by its proportions (open space 1)
//         const ratio = IMAGE_RATIO[nameKey];
//         if (ratio) {
//           const p = bestRect(f.pts, ratio, LOCK_ANGLE[nameKey]);
//           if (p) {
//             const deg = p.deg + (ROTATION_ADJUST[nameKey] || 0);
//             if (COVER_SPACE[nameKey]) {
//               return { ...base, mode: 'cover', r: coverRect(f.pts, deg) };
//             }
//             return { ...base, mode: 'fit', p: { ...p, deg } };
//           }
//         }

//         // fill the shape, clipped to it
//         const box = orientedBox(f.pts);
//         return { ...base, mode: 'fill', box, tilt: box.deg + (TILT_ADJUST[nameKey] || 0) };
//       })
//       .filter(Boolean);
//   }, [layout, pathById]);

//   /* ── one delegated handler pair instead of two closures per plot ── */
//   const handleOver = (e) => {
//     const n = e.target.getAttribute && e.target.getAttribute('data-plot');
//     if (n) setHover(n);
//   };
//   const handleClick = (e) => {
//     const n = e.target.getAttribute && e.target.getAttribute('data-plot');
//     if (n) onPick(n);
//   };

//   return (
//     <g>
//       {boundaryD && (
//         <path
//           d={boundaryD}
//           fill={KIND.road.fill}
//           fillRule="evenodd"
//           stroke="none"
//           style={{ pointerEvents: 'none' }}
//         />
//       )}

//       <g onMouseOver={handleOver} onClick={handleClick}>
//         {layout.sorted.map((f) => {
//           const k = KIND[f.kind];
//           const isPlot = f.kind === 'plot';
//           const isSel = isPlot && selected === f.name;
//           const dim = isPlot && matches && !matches.has(f.name);

//           let fill = k.fill;
//           if (isPlot) {
//             /* Off-white unless the plot has a sale state AND the status
//                view is up. Nothing else colours a plot. */
//             const st = stateOf(status, f.name);
//             fill = (showStatus && st.fill) || PLAIN_FILL;
//           }
//           if (isSel) fill = SOCKET_FILL;   // the raised copy carries the real colour

//           return (
//             <Shape
//               key={f.i}
//               d={pathById[f.i]}
//               plotName={isPlot ? f.name : undefined}
//               fill={fill}
//               stroke={isSel ? '#E9C6F2' : k.stroke}
//               strokeWidth={isSel ? SEL_STROKE : PLOT_STROKE}
//               fillOpacity={dim ? DIM_FILL : 0.92}
//               strokeOpacity={dim ? DIM_EDGE : 1}
//               opacity={hover === f.name && isPlot ? 0.85 : 1}
//             />
//           );
//         })}
//       </g>

//       {showImages && <ImagesLayer spaces={spaces} />}

//       {showNumbers && (
//         <NumbersLayer
//           plots={layout.plots}
//           sizes={numberSizes}
//           selected={selected}
//           matches={matches}
//           status={status}
//           showStatus={showStatus}
//         />
//       )}

//       <FeatureLabels features={layout.features} />
//     </g>
//   );
// }




// import React, { useMemo } from 'react';
// import { pathWithHoles } from '../../lib/geometry';
// import { curvedPlotPath } from '../../lib/plotCurves.js';
// import { fittedNumberSize } from '../../lib/labels';
// import { STATUS, statusKeyOf } from '../../theme/status';
// import {
//   DIM_EDGE, DIM_FILL, DIM_INK,
//   KIND, MAPFONT, MONO, SANS, PLOT_STROKE, SEL_STROKE, SOCKET_FILL,
// } from '../../theme/tokens';
// import space1 from "../../assets/space.png"   // check filename: maybe "space1.jpeg"?
// import anOpen from '../../assets/spaces/anandvan/anandvan-open-space-552sqm.webp';
// import anAmenity from '../../assets/spaces/anandvan/anandvan-amenity-space-558sqm.webp';
// import avOpen from '../../assets/spaces/anandvan-vihar/anandvan-vihar-open-space-2786sqm.webp';
// import avAmenity from '../../assets/spaces/anandvan-vihar/anandvan-vihar-amenity-space-2786sqm.webp';
// import { useCurrentMapId } from '../../hooks/useCurrentMapId';
// import nala from "../../assets/nala.png"   // check filename: maybe "space1.jpeg"?


// /* EVERY plot on the layout, off-white. Change this one constant to
//    recolour the whole layout. Sale colours are the only other colour. */
// const PLAIN_FILL = '#F1ECE2';

// /* ── OPEN-SPACE IMAGES ─────────────────────────────────────────────── */
// const OPEN_KIND = 'open_space';

// /* One picture per space, made in that space's plan proportions.
//    `ratio` = width / depth. `turn` (0-3) rotates a picture by quarter turns;
//    leave it out to have it picked from the shape of the space. */
// const MAP_SPACE_IMAGES = {
//   jpq982Jm0Ra98OBhBCTd: {                       // Anandvan
//     open: { src: anOpen, ratio: 1.72, fit: 'edges' },
//     amenity: { src: anAmenity, ratio: 1.55 },
//   },
//   dtGHSuIBRVEUpnJDoow4: {                       // Anandvan Vihar
//     open: { src: avOpen, ratio: 0.71 },
//     amenity: { src: avAmenity, ratio: 0.72 },
//   },
// };
// const spaceType = (f) => (/amenity/i.test(labelOf(f)) ? 'amenity'
//   : f.kind === OPEN_KIND || /open\s*space/i.test(labelOf(f)) ? 'open' : null);

// /* The four corners of an outline, clockwise from top-left on screen. */
// function cornersOf(pts) {
//   const b = orientedBox(pts);
//   let deg = b.deg, w = b.w, h = b.h;
//   if (deg > 45) { deg -= 90; [w, h] = [h, w]; }
//   if (deg < -45) { deg += 90; [w, h] = [h, w]; }
//   const c = Math.cos((deg * Math.PI) / 180), sn = Math.sin((deg * Math.PI) / 180);
//   return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
//     const x = b.cx + (i * w * c - j * h * sn) / 2;
//     const y = b.cy + (i * w * sn + j * h * c) / 2;
//     return pts.reduce((best, p) => (
//       Math.hypot(p[0] - x, p[1] - y) < Math.hypot(best[0] - x, best[1] - y) ? p : best));
//   });
// }

// /* Corners where the longest edge of each side meet. A notch (MSEB) or a
//    rounded corner then no longer pulls the picture inward; the outline clips it. */
// function edgeCorners(pts) {
//   const q = cornersOf(pts);
//   const ux = q[1][0] - q[0][0] + q[2][0] - q[3][0];
//   const uy = q[1][1] - q[0][1] + q[2][1] - q[3][1];
//   const n = Math.hypot(ux, uy) || 1;
//   const c = ux / n, sn = uy / n;
//   const cx = pts.reduce((t, p) => t + p[0], 0) / pts.length;
//   const cy = pts.reduce((t, p) => t + p[1], 0) / pts.length;
//   const side = {};                                   // top, right, bottom, left
//   pts.forEach((a, i) => {
//     const b = pts[(i + 1) % pts.length];
//     const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
//     const mx = (a[0] + b[0]) / 2 - cx, my = (a[1] + b[1]) / 2 - cy;
//     const flat = Math.abs(dx * c + dy * sn) >= Math.abs(dy * c - dx * sn);
//     const k = flat ? (my * c - mx * sn < 0 ? 0 : 2) : (mx * c + my * sn > 0 ? 1 : 3);
//     if (!side[k] || len > side[k].len) side[k] = { a, dx, dy, len };
//   });
//   const meet = (i, j) => {
//     const e = side[i], f = side[j];
//     if (!e || !f) return null;
//     const den = e.dx * f.dy - e.dy * f.dx;
//     if (!den) return null;
//     const t = ((f.a[0] - e.a[0]) * f.dy - (f.a[1] - e.a[1]) * f.dx) / den;
//     return [e.a[0] + t * e.dx, e.a[1] + t * e.dy];
//   };
//   const out = [meet(0, 3), meet(0, 1), meet(2, 1), meet(2, 3)];
//   return out.every(Boolean) ? out : q;
// }

// /* Turn the corner order so a wide picture lies along the long side. */
// function turnCorners(q, ratio, turn) {
//   const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
//   const shape = (len(q[0], q[1]) + len(q[3], q[2])) / (len(q[1], q[2]) + len(q[0], q[3]));
//   const off = (r) => Math.abs(Math.log(r / ratio));
//   const t = turn != null ? turn : off(1 / shape) + 0.1 < off(shape) ? 1 : 0;
//   return q.map((_, i) => q[(i + t) % 4]);
// }

// const OPEN_IMAGES = [
//   space1,   // OPEN SPACE 1
//   nala,   // OPEN SPACE 2
 
// ];

// const OPEN_IMAGE_BY_NAME = {
//   'OPEN SPACE': space1,
//   'OPEN SPACE 2': space1,
//   'OPEN SPACE 3': space1,
//   'AMENITY SPACE': space1,
//  'Nalha Chanelised': nala,
// };

// /* Any feature whose label contains one of these words is treated as a
//    space too (it only gets an image if one is given for it). */
// const EXTRA_SPACE_WORDS = /nmrda/i;

// /* Spaces listed here use the picture's proportions (width ÷ height). */
// const IMAGE_RATIO = {
//   'OPEN SPACE 1': 3200 / 1370,
// };

// /* Spaces listed here are COVERED completely (picture spread over the
//    full extent, clipped to the outline).
//      true  → cover the whole open space
//      false → largest undistorted rectangle inside */
// const COVER_SPACE = {
//   'OPEN SPACE 1': true,
// };

// /* Force the picture's angle in degrees (0 = upright). */
// const LOCK_ANGLE = {
//   // 'OPEN SPACE 1': 0,
// };

// /* Nudge the final angle by a few degrees. */
// const ROTATION_ADJUST = {
//   'OPEN SPACE 1': 0,
// };

// /* Used only for spaces NOT listed in IMAGE_RATIO (they fill the shape). */
// const TILT_ADJUST = {
//   'OPEN SPACE 2': 0,
//   'OPEN SPACE 3': 0,
// };

// const MIN_IMAGE_AREA = 100;   // m² — spaces smaller than this get no image

// const DEBUG_SPACES = false;   // true → list every non-plot feature in the console

// /* ── geometry helpers ───────────────────────────────────────────────── */

// // point-in-polygon (ray casting)
// function pip(x, y, poly) {
//   let inside = false;
//   for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
//     const xi = poly[i][0], yi = poly[i][1];
//     const xj = poly[j][0], yj = poly[j][1];
//     if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
//   }
//   return inside;
// }

// // does a w×h rectangle centred on (cx,cy), turned by (c,s), sit fully inside the polygon?
// function rectFits(poly, cx, cy, w, h, c, s) {
//   const S = 5;   // was 8
//   for (let k = 0; k <= S; k++) {
//     const t = k / S;
//     const pts = [
//       [-w / 2 + t * w, -h / 2],
//       [-w / 2 + t * w, h / 2],
//       [-w / 2, -h / 2 + t * h],
//       [w / 2, -h / 2 + t * h],
//     ];
//     for (const [lx, ly] of pts) {
//       if (!pip(cx + lx * c - ly * s, cy + lx * s + ly * c, poly)) return false;
//     }
//   }
//   // no corner of the polygon may poke into the rectangle
//   for (const p of poly) {
//     const dx = p[0] - cx, dy = p[1] - cy;
//     const lx = dx * c + dy * s;
//     const ly = -dx * s + dy * c;
//     if (Math.abs(lx) < w / 2 && Math.abs(ly) < h / 2) return false;
//   }
//   return true;
// }

// /* Largest rectangle of a given width÷height that fits fully inside the
//    polygon. Tries the directions of the longest edges (and their
//    perpendiculars), so the picture lines up with the open space. */
// function bestRect(pts, ratio, lockDeg) {
//   const xs = pts.map((p) => p[0]);
//   const ys = pts.map((p) => p[1]);
//   const minX = Math.min(...xs), maxX = Math.max(...xs);
//   const minY = Math.min(...ys), maxY = Math.max(...ys);
//   const bw = maxX - minX, bh = maxY - minY;

//   let thetas;
//   if (lockDeg != null) {
//     thetas = [(lockDeg * Math.PI) / 180];
//   } else {
//     const edges = [];
//     for (let i = 0; i < pts.length; i++) {
//       const a = pts[i], b = pts[(i + 1) % pts.length];
//       let deg = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
//       deg = ((deg % 180) + 180) % 180;
//       edges.push({ len: Math.hypot(b[0] - a[0], b[1] - a[1]), deg });
//     }
//     edges.sort((p, q) => q.len - p.len);
//     const degs = [];
//     for (const e of edges) {
//       if (degs.length >= 3) break;
//       if (!degs.some((d) => Math.abs((((d - e.deg + 90) % 180) + 180) % 180 - 90) < 2)) degs.push(e.deg);
//     }
//     thetas = degs.flatMap((d) => [d, d + 90]).map((d) => (d * Math.PI) / 180);
//   }

//   const G = 9;   // was 14
//   let best = { w: 0 };
//   for (const th of thetas) {
//     const c = Math.cos(th), s = Math.sin(th);
//     for (let gi = 0; gi < G; gi++) {
//       for (let gj = 0; gj < G; gj++) {
//         const cx = minX + ((gi + 0.5) / G) * bw;
//         const cy = minY + ((gj + 0.5) / G) * bh;
//         if (!pip(cx, cy, pts)) continue;
//         // skip centres that cannot beat the best so far
//         if (best.w && !rectFits(pts, cx, cy, best.w * 1.01, (best.w * 1.01) / ratio, c, s)) continue;
//         let lo = best.w || 0;
//         let hi = Math.max(bw, bh) * 1.2;
//         for (let it = 0; it < 8; it++) {   // was 10
//           const mid = (lo + hi) / 2;
//           if (rectFits(pts, cx, cy, mid, mid / ratio, c, s)) lo = mid; else hi = mid;
//         }
//         if (lo > best.w) best = { w: lo, cx, cy, th };
//       }
//     }
//   }
//   if (!best.w) return null;

//   const w = best.w * 0.985;   // a hair smaller so the edge never touches the outline
//   let deg = (best.th * 180) / Math.PI;
//   while (deg > 90) deg -= 180;
//   while (deg <= -90) deg += 180;
//   return { cx: best.cx, cy: best.cy, w, h: w / ratio, deg };
// }

// /* The rectangle, turned by `deg`, that covers the WHOLE polygon. */
// function coverRect(pts, deg) {
//   const rad = (deg * Math.PI) / 180;
//   const c = Math.cos(rad), s = Math.sin(rad);
//   let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
//   for (const p of pts) {
//     const lx = p[0] * c + p[1] * s;
//     const ly = -p[0] * s + p[1] * c;
//     if (lx < minX) minX = lx;
//     if (lx > maxX) maxX = lx;
//     if (ly < minY) minY = ly;
//     if (ly > maxY) maxY = ly;
//   }
//   const mx = (minX + maxX) / 2;
//   const my = (minY + maxY) / 2;
//   return {
//     cx: mx * c - my * s,
//     cy: mx * s + my * c,
//     w: maxX - minX,
//     h: maxY - minY,
//     deg,
//   };
// }

// /* Smallest tilted rectangle that covers the polygon (spaces that fill
//    their shape). */
// function orientedBox(pts) {
//   let best = null;
//   for (let i = 0; i < pts.length; i++) {
//     const a = pts[i];
//     const b = pts[(i + 1) % pts.length];
//     const th = Math.atan2(b[1] - a[1], b[0] - a[0]);
//     const c = Math.cos(-th), s = Math.sin(-th);

//     let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
//     for (const p of pts) {
//       const rx = p[0] * c - p[1] * s;
//       const ry = p[0] * s + p[1] * c;
//       if (rx < minX) minX = rx;
//       if (rx > maxX) maxX = rx;
//       if (ry < minY) minY = ry;
//       if (ry > maxY) maxY = ry;
//     }
//     const w = maxX - minX, h = maxY - minY;
//     if (!best || w * h < best.area) best = { area: w * h, th, w, h, minX, minY };
//   }

//   const mx = best.minX + best.w / 2;
//   const my = best.minY + best.h / 2;
//   const c = Math.cos(best.th), s = Math.sin(best.th);
//   const cx = mx * c - my * s;
//   const cy = mx * s + my * c;

//   let deg = (best.th * 180) / Math.PI;
//   const w = best.w, h = best.h;
//   while (deg > 90) deg -= 180;
//   while (deg <= -90) deg += 180;

//   return { cx, cy, w, h, deg };
// }

// const labelOf = (f) => `${f.title || ''} ${f.name || ''}`.trim();

// // is this feature one that should get an image?
// const isSpace = (f) =>
//   f.kind !== 'plot' &&
//   f.kind !== 'road' &&
//   (f.kind === OPEN_KIND ||
//     /amenity/i.test(labelOf(f)) ||
//     /open\s*space/i.test(labelOf(f)) ||
//     EXTRA_SPACE_WORDS.test(labelOf(f)));

// // "OPEN SPACE 2" → 2. Spaces with no number (like the NMRDA land) go last.
// const numOf = (f) => {
//   const m = labelOf(f).match(/\d+/);
//   return m ? parseInt(m[0], 10) : 999;
// };

// /* EVERY road name is drawn at this one size (metres on the ground) and in
//    the same font, whatever the road's width — a 9 m road and a 12 m road
//    read the same. Raise or lower this one number to resize them all. */
// const ROAD_FONT_SIZE = 2.2;
// const SPACE_FONT_SCALE = 0.7;
// /* One reading of a plot's status, shared by the shape and its number:
//    they have to agree, or a plot ends up with dark ink on a red fill.
//    `status` is undefined for the first frames, so it is guarded. */
// const stateOf = (status, name) => STATUS[statusKeyOf((status || {})[name])];

// /* ── single plot / feature shape: re-renders only if its own props change ── */
// const Shape = React.memo(function Shape({
//   d, plotName, fill, stroke, strokeWidth, fillOpacity, strokeOpacity, opacity,
// }) {
//   return (
//     <path
//       data-plot={plotName}
//       d={d}
//       fill={fill}
//       fillRule="evenodd"
//       stroke={stroke}
//       strokeWidth={strokeWidth}
//       fillOpacity={fillOpacity}
//       strokeOpacity={strokeOpacity}
//       opacity={opacity}
//       style={{ cursor: plotName ? 'pointer' : 'default' }}
//     />
//   );
// });

// /* ── open-space pictures: depend only on layout + showImages ── */
// const ImagesLayer = React.memo(function ImagesLayer({ spaces }) {
//   return spaces.map((s) => {
//     const clipId = `os-clip-${s.id}`;

//     /* Fitted corner to corner as two triangles, so nothing is cut off. */
//     if (s.mode === 'quad') {
//       const [a, b, c, d] = s.q;
//       const halves = [
//         { tri: [a, b, c], m: [b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1]] },
//         { tri: [a, c, d], m: [c[0] - d[0], c[1] - d[1], d[0] - a[0], d[1] - a[1]] },
//       ];
//       return (
//         <g key={`img${s.id}`} style={{ pointerEvents: 'none' }}>
//           <clipPath id={clipId}><path d={s.d} clipRule="evenodd" /></clipPath>
//           <g clipPath={`url(#${clipId})`}>
//             {halves.map(({ tri, m }, i) => {
//               const gx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3;
//               const gy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
//               /* grown a hair so no seam shows along the diagonal */
//               const points = tri.map((p) => `${gx + (p[0] - gx) * 1.006},${gy + (p[1] - gy) * 1.006}`).join(' ');
//               return (
//                 <g key={i}>
//                   <clipPath id={`${clipId}-${i}`}><polygon points={points} /></clipPath>
//                   <g clipPath={`url(#${clipId}-${i})`}>
//                     <image href={s.src} width="1000" height="1000" preserveAspectRatio="none"
//                       transform={`matrix(${m.map((v) => v / 1000).join(' ')} ${a[0]} ${a[1]})`} />
//                   </g>
//                 </g>
//               );
//             })}
//           </g>
//         </g>
//       );
//     }

//     // largest undistorted rectangle inside the shape (no clip)
//     if (s.mode === 'fit') {
//       const p = s.p;
//       return (
//         <image
//           key={`img${s.id}`}
//           href={s.src}
//           x={p.cx - p.w / 2}
//           y={p.cy - p.h / 2}
//           width={p.w}
//           height={p.h}
//           preserveAspectRatio="none"
//           transform={`rotate(${p.deg} ${p.cx} ${p.cy})`}
//           style={{ pointerEvents: 'none' }}
//         />
//       );
//     }

//     // 'cover' = spread over the whole space, 'fill' = fill the shape; both clipped
//     const isCover = s.mode === 'cover';
//     const r = isCover ? s.r : s.box;
//     const tilt = isCover ? r.deg : s.tilt;

//     return (
//       <g key={`img${s.id}`} style={{ pointerEvents: 'none' }}>
//         <defs>
//           <clipPath id={clipId}>
//             <path d={s.d} clipRule="evenodd" />
//           </clipPath>
//         </defs>
//         <g clipPath={`url(#${clipId})`}>
//           <image
//             href={s.src}
//             x={r.cx - r.w / 2}
//             y={r.cy - r.h / 2}
//             width={r.w}
//             height={r.h}
//             preserveAspectRatio={isCover ? 'none' : 'xMidYMid slice'}
//             transform={`rotate(${tilt} ${r.cx} ${r.cy})`}
//             opacity={isCover ? undefined : 0.95}
//           />
//         </g>
//       </g>
//     );
//   });
// });

// /* ── plot numbers: sizes are precomputed per layout ── */
// const NumbersLayer = React.memo(function NumbersLayer({
//   plots, sizes, selected, matches, status, showStatus,
// }) {
//   return plots.map((f, i) => {
//     if (f.name === selected) return null;
//     const size = sizes[i];
//     if (size < 0.85) return null;   // smaller than this is a smudge, not a number
//     const dim = matches && !matches.has(f.name);
//     /* Dark ink vanishes on the red and blue fills, so the number takes
//        whatever the status says is legible on it — and stays dark on an
//        off-white plot, which has no status to ask. */
//     const st = showStatus ? stateOf(status, f.name) : null;
//     const ink = (st && st.fill && st.ink) || '#1A1208';
//     return (
//       <text
//         key={`n${f.i}`} x={f.lp[0]} y={f.lp[1]} textAnchor="middle" dy="0.35em"
//         fontFamily={MAPFONT} fontSize={size} fontWeight="600" fill={ink}
//         fillOpacity={dim ? DIM_INK : 1}
//         style={{ pointerEvents: 'none' }}
//       >
//         {f.name}
//       </text>
//     );
//   });
// });

// /* ── road / space / amenity names: depend only on layout ──
//    A road polygon is long and thin, so its longest edge is the direction
//    the name should run, like "9 MT. WIDE ROAD" on the CAD sheet.

//    A SPACE (open space, amenity, …) gets its name placed INSIDE its own
//    outline. The old placement used the feature's label point, which on a
//    V- or L-shaped open space can fall in the notch, outside the shape.
//    Now the largest rectangle that fits wholly inside the outline is found
//    (bestRect, the same search the pictures use), the name and the area
//    are centred in it, turned with it, and sized so both lines fit.

//    The name and its area share ONE font size. */
// const SPACE_CHAR_W = 0.68;     // average glyph width, in em, incl. letter spacing
// const SPACE_LETTER_SP = 0.06;  // letter spacing, in em
// const SPACE_LINE_GAP = 1.25;   // distance between the two lines, in em
// const SPACE_MARGIN = 0.86;     // share of the box the text may use

// const areaText = (f) => (f.area > 200 ? `${Math.round(f.area).toLocaleString('en-IN')} m²` : '');

// /* Where a space's name goes: centre, angle and font size, all inside it. */
// function placeSpaceLabel(f, label) {
//   const area = areaText(f);
//   const chars = Math.max(label.length, area.length, 1);
//   const lines = area ? 2 : 1;
//   /* the text block's shape, in em: as wide as its longest line, as tall
//      as its lines — the rectangle searched for has these proportions */
//   const wEm = chars * SPACE_CHAR_W;
//   const hEm = 1 + (lines - 1) * SPACE_LINE_GAP + 0.4;
//   const box = f.pts && f.pts.length > 2 ? bestRect(f.pts, wEm / hEm) : null;
//   const cap = Math.min(Math.max(f.ir * 0.9, 1.2), 3.8) * SPACE_FONT_SCALE;
//   if (!box) {
//     return { x: f.lp[0], y: f.lp[1], angle: f.angle, size: cap, area };
//   }
//   const fit = Math.min((box.w * SPACE_MARGIN) / wEm, (box.h * SPACE_MARGIN) / hEm);
//   return {
//     x: box.cx, y: box.cy, angle: box.deg, size: Math.min(fit, cap), area,
//   };
// }

// const FeatureLabels = React.memo(function FeatureLabels({ features }) {
//   /* placements depend only on the layout: computed once, not per render */
//   const spots = useMemo(() => {
//     const m = new Map();
//     features.forEach((f) => {
//       if (f.kind === 'plot' || f.kind === 'road') return;
//       const label = (f.title || f.name || '').trim();
//       if (label) m.set(f.i, placeSpaceLabel(f, label));
//     });
//     return m;
//   }, [features]);

//   return features.map((f) => {
//     if (f.kind === 'plot') return null;
//     const label = (f.title || f.name || '').trim();
//     if (!label) return null;

//     const ink = KIND[f.kind].ink;
//     const isRoad = f.kind === 'road';

//     if (isRoad) {
//       const size = ROAD_FONT_SIZE;
//       const [x, y] = f.lp;
//       return (
//         <g
//           key={`l${f.i}`} style={{ pointerEvents: 'none' }} paintOrder="stroke"
//           stroke="rgba(0,0,0,0.45)" strokeWidth={size * 0.028}
//           transform={`rotate(${f.angle} ${x} ${y})`}
//         >
//           <text
//             x={x} y={y} textAnchor="middle" dy="0.35em"
//             fontFamily={MAPFONT} fontSize={size} fill={ink} fontWeight="600"
//           >
//             {label}
//           </text>
//         </g>
//       );
//     }

//     const sp = spots.get(f.i);
//     if (!sp || sp.size < 0.6) return null;   // too small to read: draw nothing
//     const { x, y, angle, size, area } = sp;
//     const half = area ? (SPACE_LINE_GAP * size) / 2 : 0;

//     return (
//       <g
//         key={`l${f.i}`} style={{ pointerEvents: 'none' }} paintOrder="stroke"
//         stroke="rgba(0,0,0,0.45)" strokeWidth={size * 0.028}
//         transform={`rotate(${angle} ${x} ${y})`}
//       >
//         <text
//           x={x} y={y - half} textAnchor="middle" dy="0.35em"
//           fontFamily={SANS} fontSize={size} letterSpacing={size * SPACE_LETTER_SP}
//           fill={ink} fontWeight="600"
//         >
//           {label}
//         </text>
//         {area && (
//           <text
//             x={x} y={y + half} textAnchor="middle" dy="0.35em"
//             fontFamily={SANS} fontSize={size} letterSpacing={size * SPACE_LETTER_SP}
//             fill={ink} fontWeight="600"
//           >
//             {area}
//           </text>
//         )}
//       </g>
//     );
//   });
// });

// /* ── THE LAYOUT BOUNDARY ─────────────────────────────────────────────
//    Outer edge of the whole site (`layoutBoundary`), already a ring of
//    [x, y] points in drawing-space metres. Draws nothing when absent.
//    Filled in the exact road colour, no stroke, and drawn FIRST so it
//    sits under the whole layout as a backdrop. */
// export default function PlanContent({
//   layout, selected, matches, status, showNumbers, showStatus, hover, setHover, onPick,
//   showImages = true,   // set false to hide open-space images
//   plotDetails = {},    // from usePlotDetails(): { [plotName]: { curve, sides, netArea, … } }
// }) {
//   /* ── everything below depends only on `layout`, so it runs once ── */
//   const boundaryD = useMemo(() => {
//     const b = layout.layoutBoundary;
//     return b && b.length > 2 ? pathWithHoles(b) : null;
//   }, [layout]);

//   /* Plots whose Firestore doc has curve.type === 'corner' get that corner
//      drawn as a true arc of the stored radius (4.50 m on most corner plots,
//      7.12 m on plot 1). Everything else keeps its CAD outline. */
//   const pathById = useMemo(() => {
//     const m = {};
//     layout.features.forEach((f) => {
//       const det = f.kind === 'plot' ? plotDetails[f.name] : null;
//       m[f.i] = (det && curvedPlotPath(f.pts, f.holes, det.curve)) || pathWithHoles(f.pts, f.holes);
//     });
//     return m;
//   }, [layout, plotDetails]);

//   const numberSizes = useMemo(
//     () => layout.plots.map((f) => fittedNumberSize(f, 3.2)),
//     [layout]
//   );

//   const mapId = useCurrentMapId();

//   const spaces = useMemo(() => {
//     const list = layout.features.filter(isSpace).sort((a, b) => numOf(a) - numOf(b));

//     if (DEBUG_SPACES) {
//       console.log(
//         'non-plot features [kind, label, area]:',
//         layout.features.filter((f) => f.kind !== 'plot').map((f) => [f.kind, labelOf(f), f.area])
//       );
//       console.log('spaces that get an image:', list.map(labelOf));
//     }

//     return list
//       .map((f, idx) => {
//         if (f.area != null && f.area < MIN_IMAGE_AREA) return null;

//         const mine = MAP_SPACE_IMAGES[mapId];
//         const type = mine && spaceType(f);
//         if (type) {
//           const img = mine[type];
//           const corners = img.fit === 'edges' ? edgeCorners(f.pts) : cornersOf(f.pts);
//           const q = turnCorners(corners, img.ratio, img.turn);
//           return { id: f.i, src: img.src, d: pathById[f.i], mode: 'quad', q };
//         }

//         const nameKey = (f.title || f.name || '').trim();
//         if (/amenity/i.test(nameKey) && !f.image && !OPEN_IMAGE_BY_NAME[nameKey]) return null;
//         const isNmrda = EXTRA_SPACE_WORDS.test(labelOf(f));
//         const src =
//           f.image ||
//           OPEN_IMAGE_BY_NAME[nameKey] ||
//           (isNmrda ? null : OPEN_IMAGES[idx % OPEN_IMAGES.length]);

//         // no picture for this space (e.g. the NMRDA land): draw nothing
//         if (!src) return null;

//         const base = { id: f.i, src, d: pathById[f.i] };

//         // picture placed by its proportions (open space 1)
//         const ratio = IMAGE_RATIO[nameKey];
//         if (ratio) {
//           const p = bestRect(f.pts, ratio, LOCK_ANGLE[nameKey]);
//           if (p) {
//             const deg = p.deg + (ROTATION_ADJUST[nameKey] || 0);
//             if (COVER_SPACE[nameKey]) {
//               return { ...base, mode: 'cover', r: coverRect(f.pts, deg) };
//             }
//             return { ...base, mode: 'fit', p: { ...p, deg } };
//           }
//         }

//         // fill the shape, clipped to it
//         const box = orientedBox(f.pts);
//         return { ...base, mode: 'fill', box, tilt: box.deg + (TILT_ADJUST[nameKey] || 0) };
//       })
//       .filter(Boolean);
//   }, [layout, pathById, mapId]);

//   /* ── one delegated handler pair instead of two closures per plot ── */
//   const handleOver = (e) => {
//     const n = e.target.getAttribute && e.target.getAttribute('data-plot');
//     if (n) setHover(n);
//   };
//   const handleClick = (e) => {
//     const n = e.target.getAttribute && e.target.getAttribute('data-plot');
//     if (n) onPick(n);
//   };

//   return (
//     <g>
//       {boundaryD && (
//         <path
//           d={boundaryD}
//           fill={KIND.road.fill}
//           fillRule="evenodd"
//           stroke="none"
//           style={{ pointerEvents: 'none' }}
//         />
//       )}

//       <g onMouseOver={handleOver} onClick={handleClick}>
//         {layout.sorted.map((f) => {
//           const k = KIND[f.kind];
//           const isPlot = f.kind === 'plot';
//           const isSel = isPlot && selected === f.name;
//           const dim = isPlot && matches && !matches.has(f.name);

//           let fill = k.fill;
//           if (isPlot) {
//             /* Off-white unless the plot has a sale state AND the status
//                view is up. Nothing else colours a plot. */
//             const st = stateOf(status, f.name);
//             fill = (showStatus && st.fill) || PLAIN_FILL;
//           }
//           if (isSel) fill = SOCKET_FILL;   // the raised copy carries the real colour

//           return (
//             <Shape
//               key={f.i}
//               d={pathById[f.i]}
//               plotName={isPlot ? f.name : undefined}
//               fill={fill}
//               stroke={isSel ? '#E9C6F2' : k.stroke}
//               strokeWidth={isSel ? SEL_STROKE : PLOT_STROKE}
//               fillOpacity={dim ? DIM_FILL : 0.92}
//               strokeOpacity={dim ? DIM_EDGE : 1}
//               opacity={hover === f.name && isPlot ? 0.85 : 1}
//             />
//           );
//         })}
//       </g>

//       {showImages && <ImagesLayer spaces={spaces} />}

//       {showNumbers && (
//         <NumbersLayer
//           plots={layout.plots}
//           sizes={numberSizes}
//           selected={selected}
//           matches={matches}
//           status={status}
//           showStatus={showStatus}
//         />
//       )}

//       <FeatureLabels features={layout.features} />
//     </g>
//   );
// }



import React, { useMemo } from 'react';
import { pathWithHoles } from '../../lib/geometry';
import { curvedPlotPath } from '../../lib/plotCurves.js';
import { fittedNumberSize } from '../../lib/labels';
import { STATUS, statusKeyOf } from '../../theme/status';
import {
  DIM_EDGE, DIM_FILL, DIM_INK,
  KIND, MAPFONT, MONO, SANS, PLOT_STROKE, SEL_STROKE, SOCKET_FILL,
} from '../../theme/tokens';
import space1 from "../../assets/space.png"   // check filename: maybe "space1.jpeg"?
import anOpen from '../../assets/spaces/anandvan/anandvan-open-space-552sqm.webp';
// import anAmenity from '../../assets/spaces/anandvan/anandvan-amenity-space-558sqm.webp';
import avOpen from '../../assets/spaces/anandvan-vihar/anandvan-vihar-open-space-2786sqm.webp';
import avAmenity from '../../assets/spaces/anandvan-vihar/anandvan-vihar-amenity-space-2786sqm.webp';
import { useCurrentMapId } from '../../hooks/useCurrentMapId';
import nala from "../../assets/nala.png"   // check filename: maybe "space1.jpeg"?


/* EVERY plot on the layout, off-white. Change this one constant to
   recolour the whole layout. Sale colours are the only other colour. */
const PLAIN_FILL = '#F1ECE2';

/* ── OPEN-SPACE IMAGES ─────────────────────────────────────────────── */
const OPEN_KIND = 'open_space';

/* One picture per space, made in that space's plan proportions.
   `ratio` = width / depth. `turn` (0-3) rotates a picture by quarter turns;
   leave it out to have it picked from the shape of the space. */
const MAP_SPACE_IMAGES = {
  jpq982Jm0Ra98OBhBCTd: {                       // Anandvan
    open: { src: anOpen, ratio: 1.72, fit: 'edges' },
    amenity: { src: avAmenity, ratio: 0.72 },
  },
  dtGHSuIBRVEUpnJDoow4: {                       // Anandvan Vihar
    open: { src: avOpen, ratio: 0.71, fit: 'edges' },
    amenity: { src: avAmenity, ratio: 0.72 },
  },
};
const spaceType = (f) => (/amenity/i.test(labelOf(f)) ? 'amenity'
  : f.kind === OPEN_KIND || /open\s*space/i.test(labelOf(f)) ? 'open' : null);

/* The four corners of an outline, clockwise from top-left on screen. */
function cornersOf(pts) {
  const b = orientedBox(pts);
  let deg = b.deg, w = b.w, h = b.h;
  if (deg > 45) { deg -= 90; [w, h] = [h, w]; }
  if (deg < -45) { deg += 90; [w, h] = [h, w]; }
  const c = Math.cos((deg * Math.PI) / 180), sn = Math.sin((deg * Math.PI) / 180);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
    const x = b.cx + (i * w * c - j * h * sn) / 2;
    const y = b.cy + (i * w * sn + j * h * c) / 2;
    return pts.reduce((best, p) => (
      Math.hypot(p[0] - x, p[1] - y) < Math.hypot(best[0] - x, best[1] - y) ? p : best));
  });
}

/* Corners where the longest edge of each side meet. A notch (MSEB) or a
   rounded corner then no longer pulls the picture inward; the outline clips it. */
function edgeCorners(pts) {
  const q = cornersOf(pts);
  const ux = q[1][0] - q[0][0] + q[2][0] - q[3][0];
  const uy = q[1][1] - q[0][1] + q[2][1] - q[3][1];
  const n = Math.hypot(ux, uy) || 1;
  const c = ux / n, sn = uy / n;
  const cx = pts.reduce((t, p) => t + p[0], 0) / pts.length;
  const cy = pts.reduce((t, p) => t + p[1], 0) / pts.length;
  const side = {};                                   // top, right, bottom, left
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    const mx = (a[0] + b[0]) / 2 - cx, my = (a[1] + b[1]) / 2 - cy;
    const flat = Math.abs(dx * c + dy * sn) >= Math.abs(dy * c - dx * sn);
    const k = flat ? (my * c - mx * sn < 0 ? 0 : 2) : (mx * c + my * sn > 0 ? 1 : 3);
    if (!side[k] || len > side[k].len) side[k] = { a, dx, dy, len };
  });
  const meet = (i, j) => {
    const e = side[i], f = side[j];
    if (!e || !f) return null;
    const den = e.dx * f.dy - e.dy * f.dx;
    if (!den) return null;
    const t = ((f.a[0] - e.a[0]) * f.dy - (f.a[1] - e.a[1]) * f.dx) / den;
    return [e.a[0] + t * e.dx, e.a[1] + t * e.dy];
  };
  const out = [meet(0, 3), meet(0, 1), meet(2, 1), meet(2, 3)];
  return out.every(Boolean) ? out : q;
}

/* Turn the corner order so a wide picture lies along the long side. */
function turnCorners(q, ratio, turn) {
  const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const shape = (len(q[0], q[1]) + len(q[3], q[2])) / (len(q[1], q[2]) + len(q[0], q[3]));
  const off = (r) => Math.abs(Math.log(r / ratio));
  const t = turn != null ? turn : off(1 / shape) + 0.1 < off(shape) ? 1 : 0;
  return q.map((_, i) => q[(i + t) % 4]);
}

const OPEN_IMAGES = [
  space1,   // OPEN SPACE 1
  nala,   // OPEN SPACE 2
 
];

const OPEN_IMAGE_BY_NAME = {
  'OPEN SPACE': space1,
  'OPEN SPACE 2': space1,
  'OPEN SPACE 3': space1,
  'AMENITY SPACE': space1,
 'Nalha Chanelised': nala,
};

/* Any feature whose label contains one of these words is treated as a
   space too (it only gets an image if one is given for it). */
const EXTRA_SPACE_WORDS = /nmrda/i;

/* Spaces listed here use the picture's proportions (width ÷ height). */
const IMAGE_RATIO = {
  'OPEN SPACE 1': 3200 / 1370,
};

/* Spaces listed here are COVERED completely (picture spread over the
   full extent, clipped to the outline).
     true  → cover the whole open space
     false → largest undistorted rectangle inside */
const COVER_SPACE = {
  'OPEN SPACE 1': true,
};

/* Force the picture's angle in degrees (0 = upright). */
const LOCK_ANGLE = {
  // 'OPEN SPACE 1': 0,
};

/* Nudge the final angle by a few degrees. */
const ROTATION_ADJUST = {
  'OPEN SPACE 1': 0,
};

/* Used only for spaces NOT listed in IMAGE_RATIO (they fill the shape). */
const TILT_ADJUST = {
  'OPEN SPACE 2': 0,
  'OPEN SPACE 3': 0,
};

const MIN_IMAGE_AREA = 100;   // m² — spaces smaller than this get no image

const DEBUG_SPACES = false;   // true → list every non-plot feature in the console

/* ── geometry helpers ───────────────────────────────────────────────── */

// point-in-polygon (ray casting)
function pip(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// does a w×h rectangle centred on (cx,cy), turned by (c,s), sit fully inside the polygon?
function rectFits(poly, cx, cy, w, h, c, s) {
  const S = 5;   // was 8
  for (let k = 0; k <= S; k++) {
    const t = k / S;
    const pts = [
      [-w / 2 + t * w, -h / 2],
      [-w / 2 + t * w, h / 2],
      [-w / 2, -h / 2 + t * h],
      [w / 2, -h / 2 + t * h],
    ];
    for (const [lx, ly] of pts) {
      if (!pip(cx + lx * c - ly * s, cy + lx * s + ly * c, poly)) return false;
    }
  }
  // no corner of the polygon may poke into the rectangle
  for (const p of poly) {
    const dx = p[0] - cx, dy = p[1] - cy;
    const lx = dx * c + dy * s;
    const ly = -dx * s + dy * c;
    if (Math.abs(lx) < w / 2 && Math.abs(ly) < h / 2) return false;
  }
  return true;
}

/* Largest rectangle of a given width÷height that fits fully inside the
   polygon. Tries the directions of the longest edges (and their
   perpendiculars), so the picture lines up with the open space. */
function bestRect(pts, ratio, lockDeg) {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const bw = maxX - minX, bh = maxY - minY;

  let thetas;
  if (lockDeg != null) {
    thetas = [(lockDeg * Math.PI) / 180];
  } else {
    const edges = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      let deg = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
      deg = ((deg % 180) + 180) % 180;
      edges.push({ len: Math.hypot(b[0] - a[0], b[1] - a[1]), deg });
    }
    edges.sort((p, q) => q.len - p.len);
    const degs = [];
    for (const e of edges) {
      if (degs.length >= 3) break;
      if (!degs.some((d) => Math.abs((((d - e.deg + 90) % 180) + 180) % 180 - 90) < 2)) degs.push(e.deg);
    }
    thetas = degs.flatMap((d) => [d, d + 90]).map((d) => (d * Math.PI) / 180);
  }

  const G = 9;   // was 14
  let best = { w: 0 };
  for (const th of thetas) {
    const c = Math.cos(th), s = Math.sin(th);
    for (let gi = 0; gi < G; gi++) {
      for (let gj = 0; gj < G; gj++) {
        const cx = minX + ((gi + 0.5) / G) * bw;
        const cy = minY + ((gj + 0.5) / G) * bh;
        if (!pip(cx, cy, pts)) continue;
        // skip centres that cannot beat the best so far
        if (best.w && !rectFits(pts, cx, cy, best.w * 1.01, (best.w * 1.01) / ratio, c, s)) continue;
        let lo = best.w || 0;
        let hi = Math.max(bw, bh) * 1.2;
        for (let it = 0; it < 8; it++) {   // was 10
          const mid = (lo + hi) / 2;
          if (rectFits(pts, cx, cy, mid, mid / ratio, c, s)) lo = mid; else hi = mid;
        }
        if (lo > best.w) best = { w: lo, cx, cy, th };
      }
    }
  }
  if (!best.w) return null;

  const w = best.w * 0.985;   // a hair smaller so the edge never touches the outline
  let deg = (best.th * 180) / Math.PI;
  while (deg > 90) deg -= 180;
  while (deg <= -90) deg += 180;
  return { cx: best.cx, cy: best.cy, w, h: w / ratio, deg };
}

/* The rectangle, turned by `deg`, that covers the WHOLE polygon. */
function coverRect(pts, deg) {
  const rad = (deg * Math.PI) / 180;
  const c = Math.cos(rad), s = Math.sin(rad);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of pts) {
    const lx = p[0] * c + p[1] * s;
    const ly = -p[0] * s + p[1] * c;
    if (lx < minX) minX = lx;
    if (lx > maxX) maxX = lx;
    if (ly < minY) minY = ly;
    if (ly > maxY) maxY = ly;
  }
  const mx = (minX + maxX) / 2;
  const my = (minY + maxY) / 2;
  return {
    cx: mx * c - my * s,
    cy: mx * s + my * c,
    w: maxX - minX,
    h: maxY - minY,
    deg,
  };
}

/* Smallest tilted rectangle that covers the polygon (spaces that fill
   their shape). */
function orientedBox(pts) {
  let best = null;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const th = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const c = Math.cos(-th), s = Math.sin(-th);

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of pts) {
      const rx = p[0] * c - p[1] * s;
      const ry = p[0] * s + p[1] * c;
      if (rx < minX) minX = rx;
      if (rx > maxX) maxX = rx;
      if (ry < minY) minY = ry;
      if (ry > maxY) maxY = ry;
    }
    const w = maxX - minX, h = maxY - minY;
    if (!best || w * h < best.area) best = { area: w * h, th, w, h, minX, minY };
  }

  const mx = best.minX + best.w / 2;
  const my = best.minY + best.h / 2;
  const c = Math.cos(best.th), s = Math.sin(best.th);
  const cx = mx * c - my * s;
  const cy = mx * s + my * c;

  let deg = (best.th * 180) / Math.PI;
  const w = best.w, h = best.h;
  while (deg > 90) deg -= 180;
  while (deg <= -90) deg += 180;

  return { cx, cy, w, h, deg };
}

const labelOf = (f) => `${f.title || ''} ${f.name || ''}`.trim();

// is this feature one that should get an image?
const isSpace = (f) =>
  f.kind !== 'plot' &&
  f.kind !== 'road' &&
  (f.kind === OPEN_KIND ||
    /amenity/i.test(labelOf(f)) ||
    /open\s*space/i.test(labelOf(f)) ||
    EXTRA_SPACE_WORDS.test(labelOf(f)));

// "OPEN SPACE 2" → 2. Spaces with no number (like the NMRDA land) go last.
const numOf = (f) => {
  const m = labelOf(f).match(/\d+/);
  return m ? parseInt(m[0], 10) : 999;
};

/* EVERY road name is drawn at this one size (metres on the ground) and in
   the same font, whatever the road's width — a 9 m road and a 12 m road
   read the same. Raise or lower this one number to resize them all. */
const ROAD_FONT_SIZE = 2.2;
const SPACE_FONT_SCALE = 0.7;
/* One reading of a plot's status, shared by the shape and its number:
   they have to agree, or a plot ends up with dark ink on a red fill.
   `status` is undefined for the first frames, so it is guarded. */
const stateOf = (status, name) => STATUS[statusKeyOf((status || {})[name])];

/* ── single plot / feature shape: re-renders only if its own props change ── */
const Shape = React.memo(function Shape({
  d, plotName, fill, stroke, strokeWidth, fillOpacity, strokeOpacity, opacity,
}) {
  return (
    <path
      data-plot={plotName}
      d={d}
      fill={fill}
      fillRule="evenodd"
      stroke={stroke}
      strokeWidth={strokeWidth}
      fillOpacity={fillOpacity}
      strokeOpacity={strokeOpacity}
      opacity={opacity}
      style={{ cursor: plotName ? 'pointer' : 'default' }}
    />
  );
});

/* ── open-space pictures: depend only on layout + showImages ── */
const ImagesLayer = React.memo(function ImagesLayer({ spaces }) {
  return spaces.map((s) => {
    const clipId = `os-clip-${s.id}`;

    /* Fitted corner to corner as two triangles, so nothing is cut off. */
    if (s.mode === 'quad') {
      const [a, b, c, d] = s.q;
      const halves = [
        { tri: [a, b, c], m: [b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1]] },
        { tri: [a, c, d], m: [c[0] - d[0], c[1] - d[1], d[0] - a[0], d[1] - a[1]] },
      ];
      return (
        <g key={`img${s.id}`} style={{ pointerEvents: 'none' }}>
          <clipPath id={clipId}><path d={s.d} clipRule="evenodd" /></clipPath>
          <g clipPath={`url(#${clipId})`}>
            {halves.map(({ tri, m }, i) => {
              const gx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3;
              const gy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
              /* grown a hair so no seam shows along the diagonal */
              const points = tri.map((p) => `${gx + (p[0] - gx) * 1.006},${gy + (p[1] - gy) * 1.006}`).join(' ');
              return (
                <g key={i}>
                  <clipPath id={`${clipId}-${i}`}><polygon points={points} /></clipPath>
                  <g clipPath={`url(#${clipId}-${i})`}>
                    <image href={s.src} width="1000" height="1000" preserveAspectRatio="none"
                      transform={`matrix(${m.map((v) => v / 1000).join(' ')} ${a[0]} ${a[1]})`} />
                  </g>
                </g>
              );
            })}
          </g>
        </g>
      );
    }

    // largest undistorted rectangle inside the shape (no clip)
    if (s.mode === 'fit') {
      const p = s.p;
      return (
        <image
          key={`img${s.id}`}
          href={s.src}
          x={p.cx - p.w / 2}
          y={p.cy - p.h / 2}
          width={p.w}
          height={p.h}
          preserveAspectRatio="none"
          transform={`rotate(${p.deg} ${p.cx} ${p.cy})`}
          style={{ pointerEvents: 'none' }}
        />
      );
    }

    // 'cover' = spread over the whole space, 'fill' = fill the shape; both clipped
    const isCover = s.mode === 'cover';
    const r = isCover ? s.r : s.box;
    const tilt = isCover ? r.deg : s.tilt;

    return (
      <g key={`img${s.id}`} style={{ pointerEvents: 'none' }}>
        <defs>
          <clipPath id={clipId}>
            <path d={s.d} clipRule="evenodd" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          <image
            href={s.src}
            x={r.cx - r.w / 2}
            y={r.cy - r.h / 2}
            width={r.w}
            height={r.h}
            preserveAspectRatio={isCover ? 'none' : 'xMidYMid slice'}
            transform={`rotate(${tilt} ${r.cx} ${r.cy})`}
            opacity={isCover ? undefined : 0.95}
          />
        </g>
      </g>
    );
  });
});

/* ── plot numbers: sizes are precomputed per layout ── */
const NumbersLayer = React.memo(function NumbersLayer({
  plots, sizes, selected, matches, status, showStatus,
}) {
  return plots.map((f, i) => {
    if (f.name === selected) return null;
    const size = sizes[i];
    if (size < 0.65) return null;   // smaller than this is a smudge, not a number
    const dim = matches && !matches.has(f.name);
    /* Dark ink vanishes on the red and blue fills, so the number takes
       whatever the status says is legible on it — and stays dark on an
       off-white plot, which has no status to ask. */
    const st = showStatus ? stateOf(status, f.name) : null;
    const ink = (st && st.key !== 'available' && st.fill && st.ink) || '#1A1208';
    return (
      <text
        key={`n${f.i}`} x={f.lp[0]} y={f.lp[1]} textAnchor="middle" dy="0.35em"
        fontFamily={MAPFONT} fontSize={size} fontWeight="600" fill={ink}
        fillOpacity={dim ? DIM_INK : 1}
        style={{ pointerEvents: 'none' }}
      >
        {f.name}
      </text>
    );
  });
});

/* ── road / space / amenity names: depend only on layout ──
   A road polygon is long and thin, so its longest edge is the direction
   the name should run, like "9 MT. WIDE ROAD" on the CAD sheet.

   A SPACE (open space, amenity, …) gets its name placed INSIDE its own
   outline. The old placement used the feature's label point, which on a
   V- or L-shaped open space can fall in the notch, outside the shape.
   Now the largest rectangle that fits wholly inside the outline is found
   (bestRect, the same search the pictures use), the name and the area
   are centred in it, turned with it, and sized so both lines fit.

   The name and its area share ONE font size. */
const SPACE_CHAR_W = 0.68;     // average glyph width, in em, incl. letter spacing
const SPACE_LETTER_SP = 0.06;  // letter spacing, in em
const SPACE_LINE_GAP = 1.25;   // distance between the two lines, in em
const SPACE_MARGIN = 0.86;     // share of the box the text may use

const areaText = (f) => (f.area > 200 ? `${Math.round(f.area).toLocaleString('en-IN')} m²` : '');

/* Where a space's name goes: centre, angle and font size, all inside it. */
function placeSpaceLabel(f, label) {
  const area = areaText(f);
  const chars = Math.max(label.length, area.length, 1);
  const lines = area ? 2 : 1;
  /* the text block's shape, in em: as wide as its longest line, as tall
     as its lines — the rectangle searched for has these proportions */
  const wEm = chars * SPACE_CHAR_W;
  const hEm = 1 + (lines - 1) * SPACE_LINE_GAP + 0.4;
  const box = f.pts && f.pts.length > 2 ? bestRect(f.pts, wEm / hEm) : null;
  const cap = Math.min(Math.max(f.ir * 0.9, 1.2), 3.8) * SPACE_FONT_SCALE;
  if (!box) {
    return { x: f.lp[0], y: f.lp[1], angle: f.angle, size: cap, area };
  }
  const fit = Math.min((box.w * SPACE_MARGIN) / wEm, (box.h * SPACE_MARGIN) / hEm);
  return {
    x: box.cx, y: box.cy, angle: box.deg, size: Math.min(fit, cap), area,
  };
}

const FeatureLabels = React.memo(function FeatureLabels({ features }) {
  /* placements depend only on the layout: computed once, not per render */
  const spots = useMemo(() => {
    const m = new Map();
    features.forEach((f) => {
      if (f.kind === 'plot' || f.kind === 'road') return;
      const label = (f.title || f.name || '').trim();
      if (label) m.set(f.i, placeSpaceLabel(f, label));
    });
    return m;
  }, [features]);

  return features.map((f) => {
    if (f.kind === 'plot') return null;
    const label = (f.title || f.name || '').trim();
    if (!label) return null;

    const ink = KIND[f.kind].ink;
    const isRoad = f.kind === 'road';

    if (isRoad) {
      const size = ROAD_FONT_SIZE;
      const [x, y] = f.lp;
      return (
        <g
          key={`l${f.i}`} style={{ pointerEvents: 'none' }} paintOrder="stroke"
          stroke="rgba(0,0,0,0.45)" strokeWidth={size * 0.028}
          transform={`rotate(${f.angle} ${x} ${y})`}
        >
          <text
            x={x} y={y} textAnchor="middle" dy="0.35em"
            fontFamily={MAPFONT} fontSize={size} fill={ink} fontWeight="600"
          >
            {label}
          </text>
        </g>
      );
    }

    const sp = spots.get(f.i);
    if (!sp || sp.size < 0.6) return null;   // too small to read: draw nothing
    const { x, y, angle, size, area } = sp;
    const half = area ? (SPACE_LINE_GAP * size) / 2 : 0;

    return (
      <g
        key={`l${f.i}`} style={{ pointerEvents: 'none' }} paintOrder="stroke"
        stroke="rgba(0,0,0,0.45)" strokeWidth={size * 0.028}
        transform={`rotate(${angle} ${x} ${y})`}
      >
        <text
          x={x} y={y - half} textAnchor="middle" dy="0.35em"
          fontFamily={SANS} fontSize={size} letterSpacing={size * SPACE_LETTER_SP}
          fill={ink} fontWeight="600"
        >
          {label}
        </text>
        {area && (
          <text
            x={x} y={y + half} textAnchor="middle" dy="0.35em"
            fontFamily={SANS} fontSize={size} letterSpacing={size * SPACE_LETTER_SP}
            fill={ink} fontWeight="600"
          >
            {area}
          </text>
        )}
      </g>
    );
  });
});

/* ── THE LAYOUT BOUNDARY ─────────────────────────────────────────────
   Outer edge of the whole site (`layoutBoundary`), already a ring of
   [x, y] points in drawing-space metres. Draws nothing when absent.
   Filled in the exact road colour, no stroke, and drawn FIRST so it
   sits under the whole layout as a backdrop. */
export default function PlanContent({
  layout, selected, matches, status, showNumbers, showStatus, hover, setHover, onPick,
  showImages = true,   // set false to hide open-space images
  plotDetails = {},    // from usePlotDetails(): { [plotName]: { curve, sides, netArea, … } }
}) {
  /* ── everything below depends only on `layout`, so it runs once ── */
  const boundaryD = useMemo(() => {
    const b = layout.layoutBoundary;
    return b && b.length > 2 ? pathWithHoles(b) : null;
  }, [layout]);

  /* Plots whose Firestore doc has curve.type === 'corner' get that corner
     drawn as a true arc of the stored radius (4.50 m on most corner plots,
     7.12 m on plot 1). Everything else keeps its CAD outline. */
  const pathById = useMemo(() => {
    const m = {};
    layout.features.forEach((f) => {
      const det = f.kind === 'plot' ? plotDetails[f.name] : null;
      m[f.i] = (det && curvedPlotPath(f.pts, f.holes, det.curve)) || pathWithHoles(f.pts, f.holes);
    });
    return m;
  }, [layout, plotDetails]);

  const numberSizes = useMemo(
    () => layout.plots.map((f) => fittedNumberSize(f, 2.3)),
    [layout]
  );

  const mapId = useCurrentMapId();

  const spaces = useMemo(() => {
    const list = layout.features.filter(isSpace).sort((a, b) => numOf(a) - numOf(b));

    if (DEBUG_SPACES) {
      console.log(
        'non-plot features [kind, label, area]:',
        layout.features.filter((f) => f.kind !== 'plot').map((f) => [f.kind, labelOf(f), f.area])
      );
      console.log('spaces that get an image:', list.map(labelOf));
    }

    return list
      .map((f, idx) => {
        if (f.area != null && f.area < MIN_IMAGE_AREA) return null;

        const mine = MAP_SPACE_IMAGES[mapId];
        const type = mine && spaceType(f);
        if (type) {
          const img = mine[type];
          const corners = img.fit === 'edges' ? edgeCorners(f.pts) : cornersOf(f.pts);
          const q = turnCorners(corners, img.ratio, img.turn);
          return { id: f.i, src: img.src, d: pathById[f.i], mode: 'quad', q };
        }

        const nameKey = (f.title || f.name || '').trim();
        if (/amenity/i.test(nameKey) && !f.image && !OPEN_IMAGE_BY_NAME[nameKey]) return null;
        const isNmrda = EXTRA_SPACE_WORDS.test(labelOf(f));
        const src =
          f.image ||
          OPEN_IMAGE_BY_NAME[nameKey] ||
          (isNmrda ? null : OPEN_IMAGES[idx % OPEN_IMAGES.length]);

        // no picture for this space (e.g. the NMRDA land): draw nothing
        if (!src) return null;

        const base = { id: f.i, src, d: pathById[f.i] };

        // picture placed by its proportions (open space 1)
        const ratio = IMAGE_RATIO[nameKey];
        if (ratio) {
          const p = bestRect(f.pts, ratio, LOCK_ANGLE[nameKey]);
          if (p) {
            const deg = p.deg + (ROTATION_ADJUST[nameKey] || 0);
            if (COVER_SPACE[nameKey]) {
              return { ...base, mode: 'cover', r: coverRect(f.pts, deg) };
            }
            return { ...base, mode: 'fit', p: { ...p, deg } };
          }
        }

        // fill the shape, clipped to it
        const box = orientedBox(f.pts);
        return { ...base, mode: 'fill', box, tilt: box.deg + (TILT_ADJUST[nameKey] || 0) };
      })
      .filter(Boolean);
  }, [layout, pathById, mapId]);

  /* ── one delegated handler pair instead of two closures per plot ── */
  const handleOver = (e) => {
    const n = e.target.getAttribute && e.target.getAttribute('data-plot');
    if (n) setHover(n);
  };
  const handleClick = (e) => {
    const n = e.target.getAttribute && e.target.getAttribute('data-plot');
    if (n) onPick(n);
  };

  return (
    <g>
      {boundaryD && (
        <path
          d={boundaryD}
          fill={KIND.road.fill}
          fillRule="evenodd"
          stroke="none"
          style={{ pointerEvents: 'none' }}
        />
      )}

      <g onMouseOver={handleOver} onClick={handleClick}>
        {layout.sorted.map((f) => {
          const k = KIND[f.kind];
          const isPlot = f.kind === 'plot';
          const isSel = isPlot && selected === f.name;
          const dim = isPlot && matches && !matches.has(f.name);

          let fill = k.fill;
          if (isPlot) {
            /* Off-white unless the plot has a sale state AND the status
               view is up. Nothing else colours a plot. */
            const st = stateOf(status, f.name);
            fill = (showStatus && st.key !== 'available' && st.fill) || PLAIN_FILL;
          }
          if (isSel) fill = SOCKET_FILL;   // the raised copy carries the real colour

          return (
            <Shape
              key={f.i}
              d={pathById[f.i]}
              plotName={isPlot ? f.name : undefined}
              fill={fill}
              stroke={isSel ? '#E9C6F2' : k.stroke}
              strokeWidth={isSel ? SEL_STROKE : PLOT_STROKE}
              fillOpacity={dim ? DIM_FILL : 0.92}
              strokeOpacity={dim ? DIM_EDGE : 1}
              opacity={hover === f.name && isPlot ? 0.85 : 1}
            />
          );
        })}
      </g>

      {showImages && <ImagesLayer spaces={spaces} />}

      {showNumbers && (
        <NumbersLayer
          plots={layout.plots}
          sizes={numberSizes}
          selected={selected}
          matches={matches}
          status={status}
          showStatus={showStatus}
        />
      )}

      <FeatureLabels features={layout.features} />
    </g>
  );
}