// import { useEffect, useRef } from 'react';

// /* =====================================================================
//    LandmarkLayer — nearby landmarks on the Google map.

//    • Every landmark is ALWAYS highlighted: a coloured pin with a soft
//      ring pulsing out of it, so it can be spotted at any zoom.
//    • Its name shows on HOVER (mouse), on FOCUS (keyboard) and on TAP
//      (phone — tap again or tap elsewhere to hide it).

//    Built as one google.maps.OverlayView in the float pane, so the pins
//    ride Google's own camera: pan, zoom, heading and tilt all follow with
//    no React renders. draw() only writes a transform, and only when a
//    pin actually moved. The pulse is a CSS animation on transform and
//    opacity, so it runs on the GPU and costs the page nothing.

//    Each pin is a <button>: PlanMap's document-level drag handlers skip
//    buttons, so tapping a landmark never turns the map or picks a plot.

//    DISTANCE: pass `origin` (the layout's centre, { lat, lng }) and each
//    name is shown with its distance from the layout — straight-line, as
//    the crow flies; the road distance is usually 20–40 % longer. The same
//    numbers are printed once to the console as a table.

//    Usage:
//      <LandmarkLayer maps={maps} map={map} landmarks={LANDMARKS} origin={centre} />
//    ===================================================================== */

// const STYLE_ID = 'landmark-layer-css';

// const CSS = `
// .lm-root { position: absolute; left: 0; top: 0; }
// .lm {
//   position: absolute; left: 0; top: 0; width: 0; height: 0;
//   padding: 0; margin: 0; border: 0; background: none;
//   cursor: pointer; -webkit-tap-highlight-color: transparent;
//   will-change: transform; z-index: 1;
//   --lm: #FF7A1A;
// }
// .lm--office { --lm: #2F6FDB; }
// .lm--school { --lm: #8A4FD6; }
// .lm:hover, .lm:focus-visible, .lm.is-open { z-index: 3; }
// .lm:focus { outline: none; }

// .lm-pulse, .lm-pin {
//   position: absolute; left: -15px; top: -15px;
//   width: 30px; height: 30px; border-radius: 50%;
// }
// .lm-pulse {
//   background: var(--lm); opacity: 0;
//   animation: lm-pulse 1.8s ease-out infinite;
//   pointer-events: none;
// }
// .lm-pulse + .lm-pulse { animation-delay: 0.9s; }
// .lm-pin {
//   display: grid; place-items: center;
//   background: var(--lm); color: #fff;
//   border: 2px solid #fff;
//   box-shadow: 0 2px 6px rgba(0,0,0,0.45);
//   box-sizing: border-box;
//   transition: transform 0.15s ease;
// }
// .lm:hover .lm-pin, .lm:focus-visible .lm-pin, .lm.is-open .lm-pin {
//   transform: scale(1.15);
// }
// .lm-pin svg { width: 16px; height: 16px; display: block; }

// .lm-label {
//   position: absolute; left: 0; bottom: 22px;
//   transform: translate(-50%, 4px);
//   white-space: nowrap;
//   padding: 6px 10px; border-radius: 8px;
//   background: rgba(20, 18, 14, 0.92); color: #fff;
//   font: 600 13px/1.2 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
//   box-shadow: 0 4px 14px rgba(0,0,0,0.35);
//   opacity: 0; pointer-events: none;
//   transition: opacity 0.15s ease, transform 0.15s ease;
// }
// .lm-dist {
//   display: block; margin-top: 2px;
//   font-weight: 500; font-size: 11px; opacity: 0.8;
// }
// .lm-label::after {
//   content: ''; position: absolute; left: 50%; top: 100%;
//   margin-left: -6px; border: 6px solid transparent;
//   border-top-color: rgba(20, 18, 14, 0.92);
// }
// .lm:hover .lm-label, .lm:focus-visible .lm-label, .lm.is-open .lm-label {
//   opacity: 1; transform: translate(-50%, 0);
// }

// /* a landmark with its own colour: a drop-shaped pin standing on the
//    spot, with its name always showing */
// .lm--own .lm-pin {
//   width: 34px; height: 34px; left: -17px; top: -41px;
//   border-radius: 50% 50% 50% 0; transform: rotate(-45deg);
// }
// .lm--own .lm-pin svg { transform: rotate(45deg); }
// .lm--own:hover .lm-pin, .lm--own:focus-visible .lm-pin, .lm--own.is-open .lm-pin {
//   transform: rotate(-45deg) scale(1.15);
// }
// .lm--own .lm-label, .lm--own:hover .lm-label, .lm--own.is-open .lm-label {
//   opacity: 1; transform: translate(-50%, 0); bottom: 46px;
//   background: #FFFDFA; color: #1A1612; border: 2px solid var(--lm);
//   pointer-events: auto;
// }
// .lm--own .lm-label::after { border-top-color: var(--lm); }
// .lm--own .lm-dist { display: none; }
// .lm--own:hover .lm-dist, .lm--own:focus-visible .lm-dist, .lm--own.is-open .lm-dist { display: block; }
// .lm--own.lm--below .lm-label { bottom: auto; top: 10px; }
// .lm--own.lm--below .lm-label::after {
//   top: auto; bottom: 100%; border-top-color: transparent; border-bottom-color: var(--lm);
// }
// @media (max-width: 600px) {
//   .lm--own .lm-label { font-size: 11px; padding: 3px 7px; }
// }

// @keyframes lm-pulse {
//   0%   { transform: scale(1);   opacity: 0.55; }
//   100% { transform: scale(2.8); opacity: 0; }
// }
// @media (prefers-reduced-motion: reduce) {
//   .lm-pulse { animation-duration: 4s; }
//   .lm-pulse + .lm-pulse { display: none; }
// }
// `;

// /* white glyphs, drawn for a 16 × 16 box */
// const ICONS = {
//   hotel: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M1 3h1.6v7H8V6h4.5A2.5 2.5 0 0 1 15 8.5V14h-1.6v-2H2.6v2H1zM5.2 5.5a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8z"/></svg>',
//   home: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1.5 1 7.6h2V14h3.8v-4h2.4v4H13V7.6h2z"/></svg>',
//   flag: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 1h1.6v14H3zM5.4 2H14l-2.4 3L14 8H5.4z"/></svg>',
//   water: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1C8 1 3 7 3 10.2a5 5 0 0 0 10 0C13 7 8 1 8 1z"/></svg>',
//   hall: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M5.5 5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zm0 1.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM10.5 5a4.5 4.5 0 0 0-1.6.3 5.8 5.8 0 0 1 1.1 1.3 3 3 0 1 1 0 5.8 5.8 5.8 0 0 1-1.1 1.3A4.5 4.5 0 1 0 10.5 5zM8 1l1.5 1.7L8 4.4 6.5 2.7z"/></svg>',
//   /* temple: a shikhara with a flag */
//   temple: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">'
//     + '<path d="M8 1.2v1.6l2.4-.8L8 1.2z"/>'
//     + '<path d="M8 3.2 4.6 8.2h6.8L8 3.2z"/>'
//     + '<path d="M3.6 9h8.8v1.2H3.6z"/>'
//     + '<path d="M4.4 10.6h7.2V15H9.4v-2.6a1.4 1.4 0 0 0-2.8 0V15H4.4z"/></svg>',
//   /* office: a building with columns */
//   office: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">'
//     + '<path d="M8 1.5 1.8 4.8v1.4h12.4V4.8L8 1.5z"/>'
//     + '<path d="M3 7.2h1.8v5.6H3zM7.1 7.2h1.8v5.6H7.1zM11.2 7.2H13v5.6h-1.8z"/>'
//     + '<path d="M1.8 13.6h12.4V15H1.8z"/></svg>',
//   /* school: a mortarboard */
//   school: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">'
//     + '<path d="M8 2 .8 5.6 8 9.2l5.6-2.8v4.2h1.2V5.6L8 2z"/>'
//     + '<path d="M3.6 8.6v2.6c0 1.3 2 2.4 4.4 2.4s4.4-1.1 4.4-2.4V8.6L8 10.8 3.6 8.6z"/></svg>',
// };

// /* Straight-line distance between two { lat, lng }, in metres (haversine). */
// export function distanceM(a, b) {
//   const R = 6371008.8;
//   const rad = Math.PI / 180;
//   const dLat = (b.lat - a.lat) * rad;
//   const dLng = (b.lng - a.lng) * rad;
//   const h = Math.sin(dLat / 2) ** 2
//     + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
//   return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
// }

// /* 380 m · 1.4 km — metres to the nearest 10 below a kilometre */
// export function formatDistance(m) {
//   if (!Number.isFinite(m)) return '';
//   if (m < 1000) return `${Math.max(10, Math.round(m / 10) * 10)} m`;
//   return `${(m / 1000).toFixed(1)} km`;
// }

// function ensureCss() {
//   if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
//   const el = document.createElement('style');
//   el.id = STYLE_ID;
//   el.textContent = CSS;
//   document.head.appendChild(el);
// }

// export default function LandmarkLayer({
//   maps, map, landmarks, origin, visible = true,
// }) {
//   const layerRef = useRef(null);
//   const oLat = origin ? origin.lat : null;
//   const oLng = origin ? origin.lng : null;

//   useEffect(() => {
//     if (!maps || !map || !landmarks || !landmarks.length) return undefined;
//     ensureCss();

//     const from = oLat != null && oLng != null ? { lat: oLat, lng: oLng } : null;
//     const dist = (lm) => (from ? distanceM(from, lm) : null);

//     if (from && typeof console !== 'undefined' && console.table) {
//       // eslint-disable-next-line no-console
//       console.table(landmarks.map((lm) => ({
//         landmark: lm.name, distance: formatDistance(dist(lm)),
//       })));
//     }

//     let root = null;
//     let items = [];

//     /* the dashed line from the layout to the tapped landmark */
//     let line = null;
//     const clearLine = () => { if (line) line.setMap(null); line = null; };
//     const showLine = (lm) => {
//       if (!from) return;
//       const points = [from, ...(lm.path || []), { lat: lm.lat, lng: lm.lng }];
//       line = new maps.Polyline({
//         map,
//         path: points,
//         clickable: false,
//         strokeOpacity: 0,
//         icons: [{
//           icon: { path: 'M 0,-1 0,1', strokeColor: '#FFD23F', strokeOpacity: 1, strokeWeight: 4, scale: 3 },
//           offset: '0',
//           repeat: '18px',
//         }],
//       });
//       const b = new maps.LatLngBounds();
//       points.forEach((p) => b.extend(p));
//       map.fitBounds(b, 90);
//     };

//     const closeAll = (except) => {
//       if (!except) clearLine();
//       items.forEach((it) => { if (it.el !== except) it.el.classList.remove('is-open'); });
//     };

//     class Layer extends maps.OverlayView {
//       onAdd() {
//         root = document.createElement('div');
//         root.className = 'lm-root';

//         items = landmarks.map((lm) => {
//           const type = ICONS[lm.type] ? lm.type : 'temple';
//           const el = document.createElement('button');
//           el.type = 'button';
//           el.className = `lm lm--${type}${lm.color ? ' lm--own' : ''}${lm.below ? ' lm--below' : ''}`;
//           if (lm.color) el.style.setProperty('--lm', lm.color);
//           el.setAttribute('aria-label', lm.name);
//           el.title = '';   // the label is the tooltip; no native one on top
//           el.innerHTML = '<span class="lm-pulse"></span><span class="lm-pulse"></span>'
//             + `<span class="lm-pin">${ICONS[type]}</span><span class="lm-label"></span>`;
//           /* textContent, never innerHTML, for the name */
//           const label = el.querySelector('.lm-label');
//           label.textContent = lm.name;
//           const d = dist(lm);
//           if (d != null) {
//             const small = document.createElement('span');
//             small.className = 'lm-dist';
//             small.textContent = `${formatDistance(d)} from layout`;
//             label.appendChild(small);
//             el.setAttribute('aria-label', `${lm.name}, ${formatDistance(d)} from layout`);
//           }

//           /* a tap shows the name (phones have no hover); a second tap,
//              or a tap anywhere else, hides it */
//           el.addEventListener('click', (e) => {
//             e.stopPropagation();
//             const open = !el.classList.contains('is-open');
//             closeAll(el);
//             clearLine();
//             el.classList.toggle('is-open', open);
//             if (open) showLine(lm);
//           });

//           /* the map must not pan, zoom or click through a pin */
//           if (maps.OverlayView.preventMapHitsAndGesturesFrom) {
//             maps.OverlayView.preventMapHitsAndGesturesFrom(el);
//           }

//           root.appendChild(el);
//           return { el, ll: new maps.LatLng(lm.lat, lm.lng), x: NaN, y: NaN };
//         });

//         this.getPanes().floatPane.appendChild(root);
//       }

//       draw() {
//         const proj = this.getProjection();
//         if (!proj || !root) return;
//         root.style.display = layerRef.visible === false ? 'none' : '';
//         for (let i = 0; i < items.length; i += 1) {
//           const it = items[i];
//           const p = proj.fromLatLngToDivPixel(it.ll);
//           if (!p) continue;
//           /* written only when the pin actually moved */
//           const x = Math.round(p.x * 10) / 10;
//           const y = Math.round(p.y * 10) / 10;
//           if (x !== it.x || y !== it.y) {
//             it.x = x;
//             it.y = y;
//             it.el.style.transform = `translate(${x}px, ${y}px)`;
//           }
//         }
//       }

//       onRemove() {
//         if (root && root.parentNode) root.parentNode.removeChild(root);
//         root = null;
//         items = [];
//       }
//     }

//     const layer = new Layer();
//     layerRef.current = layer;
//     layer.setMap(map);

//     /* a tap anywhere off a pin hides any open name */
//     const onDocClick = (e) => {
//       if (!e.target.closest || !e.target.closest('.lm')) closeAll(null);
//     };
//     document.addEventListener('click', onDocClick, true);

//     return () => {
//       document.removeEventListener('click', onDocClick, true);
//       clearLine();
//       layer.setMap(null);
//       layerRef.current = null;
//     };
//   }, [maps, map, landmarks, oLat, oLng]);

//   /* show / hide without rebuilding anything */
//   useEffect(() => {
//     layerRef.visible = visible;
//     if (layerRef.current) layerRef.current.draw();
//   }, [visible]);

//   return null;
// }







// import { useEffect, useRef } from 'react';

// /* =====================================================================
//    LandmarkLayer — nearby landmarks on the Google map.

//    • Every landmark is ALWAYS highlighted: a coloured pin with a soft
//      ring pulsing out of it, so it can be spotted at any zoom.
//    • Its name shows on HOVER (mouse), on FOCUS (keyboard) and on TAP
//      (phone — tap again or tap elsewhere to hide it).

//    Built as one google.maps.OverlayView in the float pane, so the pins
//    ride Google's own camera: pan, zoom, heading and tilt all follow with
//    no React renders. draw() only writes a transform, and only when a
//    pin actually moved. The pulse is a CSS animation on transform and
//    opacity, so it runs on the GPU and costs the page nothing.

//    Each pin is a <button>: PlanMap's document-level drag handlers skip
//    buttons, so tapping a landmark never turns the map or picks a plot.

//    DISTANCE: pass `origin` (the layout's centre, { lat, lng }) and each
//    name is shown with its distance from the layout — straight-line, as
//    the crow flies; the road distance is usually 20–40 % longer. The same
//    numbers are printed once to the console as a table.

//    Usage:
//      <LandmarkLayer maps={maps} map={map} landmarks={LANDMARKS} origin={centre} />
//    ===================================================================== */

// const STYLE_ID = 'landmark-layer-css';

// const CSS = `
// .lm-root { position: absolute; left: 0; top: 0; }
// .lm {
//   position: absolute; left: 0; top: 0; width: 0; height: 0;
//   padding: 0; margin: 0; border: 0; background: none;
//   cursor: pointer; -webkit-tap-highlight-color: transparent;
//   will-change: transform; z-index: 1;
//   --lm: #FF7A1A;
// }
// .lm--office { --lm: #2F6FDB; }
// .lm--school { --lm: #8A4FD6; }
// .lm:hover, .lm:focus-visible, .lm.is-open { z-index: 3; }
// .lm:focus { outline: none; }

// .lm-pulse, .lm-pin {
//   position: absolute; left: -15px; top: -15px;
//   width: 30px; height: 30px; border-radius: 50%;
// }
// .lm-pulse {
//   background: var(--lm); opacity: 0;
//   animation: lm-pulse 1.8s ease-out infinite;
//   pointer-events: none;
// }
// .lm-pulse + .lm-pulse { animation-delay: 0.9s; }
// .lm-pin {
//   display: grid; place-items: center;
//   background: var(--lm); color: #fff;
//   border: 2px solid #fff;
//   box-shadow: 0 2px 6px rgba(0,0,0,0.45);
//   box-sizing: border-box;
//   transition: transform 0.15s ease;
// }
// .lm:hover .lm-pin, .lm:focus-visible .lm-pin, .lm.is-open .lm-pin {
//   transform: scale(1.15);
// }
// .lm-pin svg { width: 16px; height: 16px; display: block; }

// .lm-label {
//   position: absolute; left: 0; bottom: 22px;
//   transform: translate(-50%, 4px);
//   white-space: nowrap;
//   padding: 6px 10px; border-radius: 8px;
//   background: rgba(20, 18, 14, 0.92); color: #fff;
//   font: 600 13px/1.2 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
//   box-shadow: 0 4px 14px rgba(0,0,0,0.35);
//   opacity: 0; pointer-events: none;
//   transition: opacity 0.15s ease, transform 0.15s ease;
// }
// .lm-dist {
//   display: block; margin-top: 2px;
//   font-weight: 500; font-size: 11px; opacity: 0.8;
// }
// .lm-label::after {
//   content: ''; position: absolute; left: 50%; top: 100%;
//   margin-left: -6px; border: 6px solid transparent;
//   border-top-color: rgba(20, 18, 14, 0.92);
// }
// .lm:hover .lm-label, .lm:focus-visible .lm-label, .lm.is-open .lm-label {
//   opacity: 1; transform: translate(-50%, 0);
// }

// /* a landmark with its own colour: a drop-shaped pin standing on the
//    spot, with its name always showing */
// .lm--own .lm-pin {
//   width: 34px; height: 34px; left: -17px; top: -41px;
//   border-radius: 50% 50% 50% 0; transform: rotate(-45deg);
// }
// .lm--own .lm-pin svg { transform: rotate(45deg); }
// .lm--own:hover .lm-pin, .lm--own:focus-visible .lm-pin, .lm--own.is-open .lm-pin {
//   transform: rotate(-45deg) scale(1.15);
// }
// .lm--own .lm-label, .lm--own:hover .lm-label, .lm--own.is-open .lm-label {
//   opacity: 1; transform: translate(-50%, 0); bottom: 46px;
//   background: #FFFDFA; color: #1A1612; border: 2px solid var(--lm);
//   pointer-events: auto;
// }
// .lm--own .lm-label::after { border-top-color: var(--lm); }
// .lm--own .lm-dist { display: none; }
// .lm--own:hover .lm-dist, .lm--own:focus-visible .lm-dist, .lm--own.is-open .lm-dist { display: block; }
// .lm--own.lm--below .lm-label { bottom: auto; top: 10px; }
// .lm--own.lm--below .lm-label::after {
//   top: auto; bottom: 100%; border-top-color: transparent; border-bottom-color: var(--lm);
// }
// @media (max-width: 600px) {
//   .lm--own .lm-label { font-size: 11px; padding: 3px 7px; }
// }

// .lm-route { position: absolute; left: 0; top: 0; pointer-events: none; }
// .lm-route svg { overflow: visible; }
// .lm-route path { fill: none; stroke-linecap: round; stroke-linejoin: round; }
// .lm-route .lm-shadow { stroke: rgba(0,0,0,0.35); stroke-width: 7; }
// .lm-route .lm-stems { stroke: rgba(255,255,255,0.55); stroke-width: 1.5; }
// .lm-route .lm-glow { stroke: var(--route); stroke-width: 18; opacity: 0.35; }
// .lm-route .lm-casing { stroke: #fff; stroke-width: 9; }
// .lm-route .lm-core { stroke: var(--route); stroke-width: 5; }
// .lm-route .lm-glow, .lm-route .lm-casing, .lm-route .lm-core {
//   stroke-dasharray: 100 100; animation: lm-draw 0.9s ease-out both;
// }
// .lm-route .lm-flow {
//   stroke: #fff; stroke-width: 2.5; stroke-dasharray: 8 18;
//   animation: lm-flow 0.8s linear infinite;
// }
// .lm-route .lm-start, .lm-route .lm-ball { fill: #fff; stroke: var(--route); stroke-width: 4; }
// .lm-route--lite .lm-flow { animation: none; }
// @keyframes lm-draw { from { stroke-dashoffset: 100; } to { stroke-dashoffset: 0; } }
// @keyframes lm-flow { to { stroke-dashoffset: -26; } }
// @media (prefers-reduced-motion: reduce) {
//   .lm-route path { animation: none !important; }
//   .lm-route .lm-ball { display: none; }
// }

// @keyframes lm-pulse {
//   0%   { transform: scale(1);   opacity: 0.55; }
//   100% { transform: scale(2.8); opacity: 0; }
// }
// @media (prefers-reduced-motion: reduce) {
//   .lm-pulse { animation-duration: 4s; }
//   .lm-pulse + .lm-pulse { display: none; }
// }
// `;

// /* white glyphs, drawn for a 16 × 16 box */
// const ICONS = {
//   hotel: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M1 3h1.6v7H8V6h4.5A2.5 2.5 0 0 1 15 8.5V14h-1.6v-2H2.6v2H1zM5.2 5.5a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8z"/></svg>',
//   home: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1.5 1 7.6h2V14h3.8v-4h2.4v4H13V7.6h2z"/></svg>',
//   flag: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 1h1.6v14H3zM5.4 2H14l-2.4 3L14 8H5.4z"/></svg>',
//   water: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1C8 1 3 7 3 10.2a5 5 0 0 0 10 0C13 7 8 1 8 1z"/></svg>',
//   hall: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M5.5 5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zm0 1.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM10.5 5a4.5 4.5 0 0 0-1.6.3 5.8 5.8 0 0 1 1.1 1.3 3 3 0 1 1 0 5.8 5.8 5.8 0 0 1-1.1 1.3A4.5 4.5 0 1 0 10.5 5zM8 1l1.5 1.7L8 4.4 6.5 2.7z"/></svg>',
//   /* temple: a shikhara with a flag */
//   temple: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">'
//     + '<path d="M8 1.2v1.6l2.4-.8L8 1.2z"/>'
//     + '<path d="M8 3.2 4.6 8.2h6.8L8 3.2z"/>'
//     + '<path d="M3.6 9h8.8v1.2H3.6z"/>'
//     + '<path d="M4.4 10.6h7.2V15H9.4v-2.6a1.4 1.4 0 0 0-2.8 0V15H4.4z"/></svg>',
//   /* office: a building with columns */
//   office: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">'
//     + '<path d="M8 1.5 1.8 4.8v1.4h12.4V4.8L8 1.5z"/>'
//     + '<path d="M3 7.2h1.8v5.6H3zM7.1 7.2h1.8v5.6H7.1zM11.2 7.2H13v5.6h-1.8z"/>'
//     + '<path d="M1.8 13.6h12.4V15H1.8z"/></svg>',
//   /* school: a mortarboard */
//   school: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">'
//     + '<path d="M8 2 .8 5.6 8 9.2l5.6-2.8v4.2h1.2V5.6L8 2z"/>'
//     + '<path d="M3.6 8.6v2.6c0 1.3 2 2.4 4.4 2.4s4.4-1.1 4.4-2.4V8.6L8 10.8 3.6 8.6z"/></svg>',
// };

// /* Straight-line distance between two { lat, lng }, in metres (haversine). */
// export function distanceM(a, b) {
//   const R = 6371008.8;
//   const rad = Math.PI / 180;
//   const dLat = (b.lat - a.lat) * rad;
//   const dLng = (b.lng - a.lng) * rad;
//   const h = Math.sin(dLat / 2) ** 2
//     + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
//   return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
// }

// /* 380 m · 1.4 km — metres to the nearest 10 below a kilometre */
// export function formatDistance(m) {
//   if (!Number.isFinite(m)) return '';
//   if (m < 1000) return `${Math.max(10, Math.round(m / 10) * 10)} m`;
//   return `${(m / 1000).toFixed(1)} km`;
// }

// function ensureCss() {
//   if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
//   const el = document.createElement('style');
//   el.id = STYLE_ID;
//   el.textContent = CSS;
//   document.head.appendChild(el);
// }

// export default function LandmarkLayer({
//   maps, map, landmarks, origin, visible = true,
// }) {
//   const layerRef = useRef(null);
//   const oLat = origin ? origin.lat : null;
//   const oLng = origin ? origin.lng : null;

//   useEffect(() => {
//     if (!maps || !map || !landmarks || !landmarks.length) return undefined;
//     ensureCss();

//     const from = oLat != null && oLng != null ? { lat: oLat, lng: oLng } : null;
//     const dist = (lm) => (from ? distanceM(from, lm) : null);

//     if (from && typeof console !== 'undefined' && console.table) {
//       // eslint-disable-next-line no-console
//       console.table(landmarks.map((lm) => ({
//         landmark: lm.name, distance: formatDistance(dist(lm)),
//       })));
//     }

//     let root = null;
//     let items = [];

//     /* the route from the layout to the tapped landmark: an arch standing
//        above the ground, with its shadow underneath */
//     let route = null;
//     let idle = null;
//     const clearLine = () => {
//       if (idle) maps.event.removeListener(idle);
//       if (route) route.setMap(null);
//       idle = null;
//       route = null;
//     };

//     const showLine = (lm) => {
//       if (!from) return;
//       const to = { lat: lm.lat, lng: lm.lng };
//       const way = [from, ...(lm.path || []), to];
//       /* many points along the way, so the arch is smooth */
//       const ground = [];
//       for (let i = 1; i < way.length; i += 1) {
//         const steps = Math.max(8, Math.ceil(32 / (way.length - 1)));
//         for (let j = i === 1 ? 0 : 1; j <= steps; j += 1) {
//           const t = j / steps;
//           ground.push(new maps.LatLng(
//             way[i - 1].lat + (way[i].lat - way[i - 1].lat) * t,
//             way[i - 1].lng + (way[i].lng - way[i - 1].lng) * t,
//           ));
//         }
//       }

//       /* phones: draw the arch once, with nothing looping on top of it */
//       const lite = window.matchMedia('(pointer: coarse), (max-width: 600px)').matches;

//       class Route extends maps.OverlayView {
//         onAdd() {
//           this.el = document.createElement('div');
//           this.el.className = lite ? 'lm-route lm-route--lite' : 'lm-route';
//           this.el.style.setProperty('--route', lm.color || '#FFB020');
//           this.el.innerHTML = '<svg width="1" height="1">'
//             + '<path class="lm-shadow"/>'
//             + '<path class="lm-stems"/>'
//             + '<path class="lm-glow" pathLength="100"/>'
//             + '<path class="lm-casing" pathLength="100"/>'
//             + '<path class="lm-core" pathLength="100"/>'
//             + '<path class="lm-flow"/>'
//             + '<ellipse class="lm-start" rx="9" ry="6"/>'
//             + '<circle class="lm-ball" r="7"><animateMotion dur="2.4s" repeatCount="indefinite"/></circle>'
//             + '</svg>';
//           if (lite) this.el.querySelector('.lm-ball').remove();
//           /* looked up once, not on every frame */
//           const q = (c) => this.el.querySelector(c);
//           this.arches = ['.lm-glow', '.lm-casing', '.lm-core', '.lm-flow'].map(q);
//           this.shadow = q('.lm-shadow');
//           this.stems = q('.lm-stems');
//           this.start = q('.lm-start');
//           this.motion = q('animateMotion');
//           this.key = '';
//           this.getPanes().floatPane.prepend(this.el);
//         }

//         draw() {
//           const proj = this.getProjection();
//           if (!proj || !this.el) return;
//           const flat = ground.map((ll) => proj.fromLatLngToDivPixel(ll));
//           const first = flat[0];
//           const end = flat[flat.length - 1];
//           const length = Math.hypot(end.x - first.x, end.y - first.y);
//           /* taller as the map tilts, still visible from straight above */
//           const tilt = map.getTilt() || 0;
//           /* a plain pan leaves these unchanged: nothing to redraw */
//           const mid = flat[Math.floor(flat.length / 2)];
//           const key = [first.x, first.y, mid.x, mid.y, end.x, end.y, tilt]
//             .map((v) => v.toFixed(1)).join();
//           if (key === this.key) return;
//           this.key = key;
//           const lean = Math.max(0.45, Math.sin((tilt * Math.PI) / 180));
//           const height = Math.min(260, length * 0.45) * lean;
//           const top = flat.map((p, i) => {
//             const t = i / (flat.length - 1);
//             return { x: p.x, y: p.y - 4 * t * (1 - t) * height };
//           });
//           const d = (pts) => `M${pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('L')}`;
//           const arch = d(top);
//           this.arches.forEach((p) => p.setAttribute('d', arch));
//           this.shadow.setAttribute('d', d(flat));
//           /* thin posts from the arch down to its shadow */
//           this.stems.setAttribute('d', [0.2, 0.35, 0.5, 0.65, 0.8].map((t) => {
//             const i = Math.round(t * (flat.length - 1));
//             return d([top[i], flat[i]]);
//           }).join(''));
//           this.start.setAttribute('cx', first.x);
//           this.start.setAttribute('cy', first.y);
//           if (this.motion.isConnected) this.motion.setAttribute('path', arch);
//         }

//         onRemove() {
//           if (this.el) this.el.remove();
//           this.el = null;
//         }
//       }

//       route = new Route();
//       route.setMap(map);

//       const bounds = new maps.LatLngBounds();
//       way.forEach((p) => bounds.extend(p));
//       /* margins in proportion to the screen, so a phone isn't over-zoomed-out */
//       const { clientWidth: w, clientHeight: h } = map.getDiv();
//       const side = Math.round(Math.min(90, w * 0.1));
//       map.fitBounds(bounds, {
//         top: Math.round(Math.min(200, h * 0.28)), right: side, left: side, bottom: Math.round(Math.min(90, h * 0.12)),
//       });
//       /* fitBounds looks straight down, so tilt once it has settled */
//       idle = maps.event.addListenerOnce(map, 'idle', () => map.setTilt(lite ? 45 : 60));
//     };

//     const closeAll = (except) => {
//       if (!except) clearLine();
//       items.forEach((it) => { if (it.el !== except) it.el.classList.remove('is-open'); });
//     };

//     class Layer extends maps.OverlayView {
//       onAdd() {
//         root = document.createElement('div');
//         root.className = 'lm-root';

//         items = landmarks.map((lm) => {
//           const type = ICONS[lm.type] ? lm.type : 'temple';
//           const el = document.createElement('button');
//           el.type = 'button';
//           el.className = `lm lm--${type}${lm.color ? ' lm--own' : ''}${lm.below ? ' lm--below' : ''}`;
//           if (lm.color) el.style.setProperty('--lm', lm.color);
//           el.setAttribute('aria-label', lm.name);
//           el.title = '';   // the label is the tooltip; no native one on top
//           el.innerHTML = '<span class="lm-pulse"></span><span class="lm-pulse"></span>'
//             + `<span class="lm-pin">${ICONS[type]}</span><span class="lm-label"></span>`;
//           /* textContent, never innerHTML, for the name */
//           const label = el.querySelector('.lm-label');
//           label.textContent = lm.name;
//           const d = dist(lm);
//           if (d != null) {
//             const small = document.createElement('span');
//             small.className = 'lm-dist';
//             small.textContent = `${formatDistance(d)} from layout`;
//             label.appendChild(small);
//             el.setAttribute('aria-label', `${lm.name}, ${formatDistance(d)} from layout`);
//           }

//           /* a tap shows the name (phones have no hover); a second tap,
//              or a tap anywhere else, hides it */
//           el.addEventListener('click', (e) => {
//             e.stopPropagation();
//             const open = !el.classList.contains('is-open');
//             closeAll(el);
//             clearLine();
//             el.classList.toggle('is-open', open);
//             if (open) showLine(lm);
//           });

//           /* the map must not pan, zoom or click through a pin */
//           if (maps.OverlayView.preventMapHitsAndGesturesFrom) {
//             maps.OverlayView.preventMapHitsAndGesturesFrom(el);
//           }

//           root.appendChild(el);
//           return { el, ll: new maps.LatLng(lm.lat, lm.lng), x: NaN, y: NaN };
//         });

//         this.getPanes().floatPane.appendChild(root);
//       }

//       draw() {
//         const proj = this.getProjection();
//         if (!proj || !root) return;
//         root.style.display = layerRef.visible === false ? 'none' : '';
//         for (let i = 0; i < items.length; i += 1) {
//           const it = items[i];
//           const p = proj.fromLatLngToDivPixel(it.ll);
//           if (!p) continue;
//           /* written only when the pin actually moved */
//           const x = Math.round(p.x * 10) / 10;
//           const y = Math.round(p.y * 10) / 10;
//           if (x !== it.x || y !== it.y) {
//             it.x = x;
//             it.y = y;
//             it.el.style.transform = `translate(${x}px, ${y}px)`;
//           }
//         }
//       }

//       onRemove() {
//         if (root && root.parentNode) root.parentNode.removeChild(root);
//         root = null;
//         items = [];
//       }
//     }

//     const layer = new Layer();
//     layerRef.current = layer;
//     layer.setMap(map);

//     /* a tap anywhere off a pin hides any open name */
//     const onDocClick = (e) => {
//       if (!e.target.closest || !e.target.closest('.lm')) closeAll(null);
//     };
//     document.addEventListener('click', onDocClick, true);

//     return () => {
//       document.removeEventListener('click', onDocClick, true);
//       clearLine();
//       layer.setMap(null);
//       layerRef.current = null;
//     };
//   }, [maps, map, landmarks, oLat, oLng]);

//   /* show / hide without rebuilding anything */
//   useEffect(() => {
//     layerRef.visible = visible;
//     if (layerRef.current) layerRef.current.draw();
//   }, [visible]);

//   return null;
// }





import { useEffect, useRef } from 'react';

/* =====================================================================
   LandmarkLayer — nearby landmarks on the Google map.

   • Every landmark is ALWAYS highlighted: a coloured pin with a soft
     ring pulsing out of it, so it can be spotted at any zoom.
   • Its name shows on HOVER (mouse), on FOCUS (keyboard) and on TAP
     (phone — tap again or tap elsewhere to hide it).

   Built as one google.maps.OverlayView in the float pane, so the pins
   ride Google's own camera: pan, zoom, heading and tilt all follow with
   no React renders. draw() only writes a transform, and only when a
   pin actually moved. The pulse is a CSS animation on transform and
   opacity, so it runs on the GPU and costs the page nothing.

   Each pin is a <button>: PlanMap's document-level drag handlers skip
   buttons, so tapping a landmark never turns the map or picks a plot.

   DISTANCE: pass `origin` (the layout's centre, { lat, lng }) and each
   name is shown with its distance from the layout — straight-line, as
   the crow flies; the road distance is usually 20–40 % longer. The same
   numbers are printed once to the console as a table.

   Usage:
     <LandmarkLayer maps={maps} map={map} landmarks={LANDMARKS} origin={centre} />
   ===================================================================== */

const STYLE_ID = 'landmark-layer-css';

const CSS = `
.lm-root { position: absolute; left: 0; top: 0; }
.lm {
  position: absolute; left: 0; top: 0; width: 0; height: 0;
  padding: 0; margin: 0; border: 0; background: none;
  cursor: pointer; -webkit-tap-highlight-color: transparent;
  will-change: transform; z-index: 1;
  --lm: #FF7A1A;
}
.lm--office { --lm: #2F6FDB; }
.lm--school { --lm: #8A4FD6; }
.lm:hover, .lm:focus-visible, .lm.is-open { z-index: 3; }
.lm:focus { outline: none; }

.lm-pulse, .lm-pin {
  position: absolute; left: -15px; top: -15px;
  width: 30px; height: 30px; border-radius: 50%;
}
.lm-pulse {
  background: var(--lm); opacity: 0;
  animation: lm-pulse 1.8s ease-out infinite;
  pointer-events: none;
}
.lm-pulse + .lm-pulse { animation-delay: 0.9s; }
.lm-pin {
  display: grid; place-items: center;
  background: var(--lm); color: #fff;
  border: 2px solid #fff;
  box-shadow: 0 2px 6px rgba(0,0,0,0.45);
  box-sizing: border-box;
  transition: transform 0.15s ease;
}
.lm:hover .lm-pin, .lm:focus-visible .lm-pin, .lm.is-open .lm-pin {
  transform: scale(1.15);
}
.lm-pin svg { width: 16px; height: 16px; display: block; }

.lm-label {
  position: absolute; left: 0; bottom: 22px;
  transform: translate(-50%, 4px);
  white-space: nowrap;
  padding: 6px 10px; border-radius: 8px;
  background: rgba(20, 18, 14, 0.92); color: #fff;
  font: 600 13px/1.2 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  box-shadow: 0 4px 14px rgba(0,0,0,0.35);
  opacity: 0; pointer-events: none;
  transition: opacity 0.15s ease, transform 0.15s ease;
}
.lm-dist {
  display: block; margin-top: 2px;
  font-weight: 500; font-size: 11px; opacity: 0.8;
}
.lm-label::after {
  content: ''; position: absolute; left: 50%; top: 100%;
  margin-left: -6px; border: 6px solid transparent;
  border-top-color: rgba(20, 18, 14, 0.92);
}
.lm:hover .lm-label, .lm:focus-visible .lm-label, .lm.is-open .lm-label {
  opacity: 1; transform: translate(-50%, 0);
}

/* a landmark with its own colour: a drop-shaped pin standing on the
   spot, with its name always showing */
.lm--own .lm-pin {
  width: 34px; height: 34px; left: -17px; top: -41px;
  border-radius: 50% 50% 50% 0; transform: rotate(-45deg);
}
.lm--own .lm-pin svg { transform: rotate(45deg); }
.lm--own:hover .lm-pin, .lm--own:focus-visible .lm-pin, .lm--own.is-open .lm-pin {
  transform: rotate(-45deg) scale(1.15);
}
.lm--own .lm-label, .lm--own:hover .lm-label, .lm--own.is-open .lm-label {
  opacity: 1; transform: translate(-50%, 0); bottom: 46px;
  background: #FFFDFA; color: #1A1612; border: 2px solid var(--lm);
  pointer-events: auto;
}
.lm--own .lm-label::after { border-top-color: var(--lm); }
.lm--own .lm-dist { display: none; }
.lm--own:hover .lm-dist, .lm--own:focus-visible .lm-dist, .lm--own.is-open .lm-dist { display: block; }
.lm--own.lm--below .lm-label { bottom: auto; top: 10px; }
.lm--own.lm--below .lm-label::after {
  top: auto; bottom: 100%; border-top-color: transparent; border-bottom-color: var(--lm);
}
@media (max-width: 600px) {
  .lm--own .lm-label { font-size: 11px; padding: 3px 7px; }
}

.lm-route { position: absolute; left: 0; top: 0; pointer-events: none; }
.lm-route svg { overflow: visible; }
.lm-route path { fill: none; stroke-linecap: round; stroke-linejoin: round; }
.lm-route .lm-shadow { stroke: rgba(0,0,0,0.35); stroke-width: 7; }
.lm-route .lm-stems { stroke: rgba(255,255,255,0.55); stroke-width: 1.5; }
.lm-route .lm-glow { stroke: var(--route); stroke-width: 18; opacity: 0.35; }
.lm-route .lm-casing { stroke: #fff; stroke-width: 9; }
.lm-route .lm-core { stroke: var(--route); stroke-width: 5; }
.lm-route .lm-glow, .lm-route .lm-casing, .lm-route .lm-core {
  stroke-dasharray: 100 100; animation: lm-draw 0.9s ease-out both;
}
.lm-route .lm-flow {
  stroke: #fff; stroke-width: 2.5; stroke-dasharray: 8 18;
  animation: lm-flow 0.8s linear infinite;
}
.lm-route .lm-start, .lm-route .lm-ball { fill: #fff; stroke: var(--route); stroke-width: 4; }
.lm-route--lite .lm-flow { animation: none; }
@keyframes lm-draw { from { stroke-dashoffset: 100; } to { stroke-dashoffset: 0; } }
@keyframes lm-flow { to { stroke-dashoffset: -26; } }
@media (prefers-reduced-motion: reduce) {
  .lm-route path { animation: none !important; }
  .lm-route .lm-ball { display: none; }
}

@keyframes lm-pulse {
  0%   { transform: scale(1);   opacity: 0.55; }
  100% { transform: scale(2.8); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .lm-pulse { animation-duration: 4s; }
  .lm-pulse + .lm-pulse { display: none; }
}
`;

/* white glyphs, drawn for a 16 × 16 box */
const ICONS = {
  hotel: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M1 3h1.6v7H8V6h4.5A2.5 2.5 0 0 1 15 8.5V14h-1.6v-2H2.6v2H1zM5.2 5.5a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8z"/></svg>',
  home: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1.5 1 7.6h2V14h3.8v-4h2.4v4H13V7.6h2z"/></svg>',
  flag: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 1h1.6v14H3zM5.4 2H14l-2.4 3L14 8H5.4z"/></svg>',
  water: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1C8 1 3 7 3 10.2a5 5 0 0 0 10 0C13 7 8 1 8 1z"/></svg>',
  hall: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M5.5 5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zm0 1.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM10.5 5a4.5 4.5 0 0 0-1.6.3 5.8 5.8 0 0 1 1.1 1.3 3 3 0 1 1 0 5.8 5.8 5.8 0 0 1-1.1 1.3A4.5 4.5 0 1 0 10.5 5zM8 1l1.5 1.7L8 4.4 6.5 2.7z"/></svg>',
  /* temple: a shikhara with a flag */
  temple: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">'
    + '<path d="M8 1.2v1.6l2.4-.8L8 1.2z"/>'
    + '<path d="M8 3.2 4.6 8.2h6.8L8 3.2z"/>'
    + '<path d="M3.6 9h8.8v1.2H3.6z"/>'
    + '<path d="M4.4 10.6h7.2V15H9.4v-2.6a1.4 1.4 0 0 0-2.8 0V15H4.4z"/></svg>',
  /* office: a building with columns */
  office: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">'
    + '<path d="M8 1.5 1.8 4.8v1.4h12.4V4.8L8 1.5z"/>'
    + '<path d="M3 7.2h1.8v5.6H3zM7.1 7.2h1.8v5.6H7.1zM11.2 7.2H13v5.6h-1.8z"/>'
    + '<path d="M1.8 13.6h12.4V15H1.8z"/></svg>',
  /* school: a mortarboard */
  school: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">'
    + '<path d="M8 2 .8 5.6 8 9.2l5.6-2.8v4.2h1.2V5.6L8 2z"/>'
    + '<path d="M3.6 8.6v2.6c0 1.3 2 2.4 4.4 2.4s4.4-1.1 4.4-2.4V8.6L8 10.8 3.6 8.6z"/></svg>',
};

/* Straight-line distance between two { lat, lng }, in metres (haversine). */
export function distanceM(a, b) {
  const R = 6371008.8;
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/* 380 m · 1.4 km — metres to the nearest 10 below a kilometre */
export function formatDistance(m) {
  if (!Number.isFinite(m)) return '';
  if (m < 1000) return `${Math.max(10, Math.round(m / 10) * 10)} m`;
  return `${(m / 1000).toFixed(1)} km`;
}

function ensureCss() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const el = document.createElement('style');
  el.id = STYLE_ID;
  el.textContent = CSS;
  document.head.appendChild(el);
}

export default function LandmarkLayer({
  maps, map, landmarks, origin, visible = true,
}) {
  const layerRef = useRef(null);
  const oLat = origin ? origin.lat : null;
  const oLng = origin ? origin.lng : null;

  useEffect(() => {
    if (!maps || !map || !landmarks || !landmarks.length) return undefined;
    ensureCss();

    const from = oLat != null && oLng != null ? { lat: oLat, lng: oLng } : null;
    const dist = (lm) => (from ? distanceM(from, lm) : null);

    if (from && typeof console !== 'undefined' && console.table) {
      // eslint-disable-next-line no-console
      console.table(landmarks.map((lm) => ({
        landmark: lm.name, distance: formatDistance(dist(lm)),
      })));
    }

    let root = null;
    let items = [];

    /* the route from the layout to the tapped landmark: an arch standing
       above the ground, with its shadow underneath */
    let route = null;
    let idle = null;
    const clearLine = () => {
      if (idle) maps.event.removeListener(idle);
      if (route) route.setMap(null);
      idle = null;
      route = null;
    };

    const showLine = (lm) => {
      if (!from) return;
      const to = { lat: lm.lat, lng: lm.lng };
      const way = [from, ...(lm.path || []), to];
      /* many points along the way, so the arch is smooth */
      const ground = [];
      for (let i = 1; i < way.length; i += 1) {
        const steps = Math.max(8, Math.ceil(32 / (way.length - 1)));
        for (let j = i === 1 ? 0 : 1; j <= steps; j += 1) {
          const t = j / steps;
          ground.push(new maps.LatLng(
            way[i - 1].lat + (way[i].lat - way[i - 1].lat) * t,
            way[i - 1].lng + (way[i].lng - way[i - 1].lng) * t,
          ));
        }
      }

      /* phones: draw the arch once, with nothing looping on top of it */
      const lite = window.matchMedia('(pointer: coarse), (max-width: 600px)').matches;

      class Route extends maps.OverlayView {
        onAdd() {
          this.el = document.createElement('div');
          this.el.className = lite ? 'lm-route lm-route--lite' : 'lm-route';
          this.el.style.setProperty('--route', lm.color || '#FFB020');
          this.el.innerHTML = '<svg width="1" height="1">'
            + '<path class="lm-shadow"/>'
            + '<path class="lm-stems"/>'
            + '<path class="lm-glow" pathLength="100"/>'
            + '<path class="lm-casing" pathLength="100"/>'
            + '<path class="lm-core" pathLength="100"/>'
            + '<path class="lm-flow"/>'
            + '<ellipse class="lm-start" rx="9" ry="6"/>'
            + '<circle class="lm-ball" r="7"><animateMotion dur="2.4s" repeatCount="indefinite"/></circle>'
            + '</svg>';
          if (lite) this.el.querySelector('.lm-ball').remove();
          /* looked up once, not on every frame */
          const q = (c) => this.el.querySelector(c);
          this.arches = ['.lm-glow', '.lm-casing', '.lm-core', '.lm-flow'].map(q);
          this.shadow = q('.lm-shadow');
          this.stems = q('.lm-stems');
          this.start = q('.lm-start');
          this.motion = q('animateMotion');
          this.key = '';
          this.getPanes().floatPane.prepend(this.el);
        }

        draw() {
          const proj = this.getProjection();
          if (!proj || !this.el) return;
          const flat = ground.map((ll) => proj.fromLatLngToDivPixel(ll));
          const first = flat[0];
          const end = flat[flat.length - 1];
          const length = Math.hypot(end.x - first.x, end.y - first.y);
          /* taller as the map tilts, still visible from straight above */
          const tilt = map.getTilt() || 0;
          /* a plain pan leaves these unchanged: nothing to redraw */
          const mid = flat[Math.floor(flat.length / 2)];
          const key = [first.x, first.y, mid.x, mid.y, end.x, end.y, tilt]
            .map((v) => v.toFixed(1)).join();
          if (key === this.key) return;
          this.key = key;
          const lean = Math.max(0.45, Math.sin((tilt * Math.PI) / 180));
          const height = Math.min(260, length * 0.45) * lean;
          const top = flat.map((p, i) => {
            const t = i / (flat.length - 1);
            return { x: p.x, y: p.y - 4 * t * (1 - t) * height };
          });
          const d = (pts) => `M${pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('L')}`;
          const arch = d(top);
          this.arches.forEach((p) => p.setAttribute('d', arch));
          this.shadow.setAttribute('d', d(flat));
          /* thin posts from the arch down to its shadow */
          this.stems.setAttribute('d', [0.2, 0.35, 0.5, 0.65, 0.8].map((t) => {
            const i = Math.round(t * (flat.length - 1));
            return d([top[i], flat[i]]);
          }).join(''));
          this.start.setAttribute('cx', first.x);
          this.start.setAttribute('cy', first.y);
          if (this.motion) this.motion.setAttribute('path', arch);
        }

        onRemove() {
          if (this.el) this.el.remove();
          this.el = null;
        }
      }

      route = new Route();
      route.setMap(map);

      const bounds = new maps.LatLngBounds();
      way.forEach((p) => bounds.extend(p));
      /* margins in proportion to the screen, so a phone isn't over-zoomed-out */
      const { clientWidth: w, clientHeight: h } = map.getDiv();
      const side = Math.round(Math.min(90, w * 0.1));
      map.fitBounds(bounds, {
        top: Math.round(Math.min(200, h * 0.28)), right: side, left: side, bottom: Math.round(Math.min(90, h * 0.12)),
      });
      /* fitBounds looks straight down, so tilt once it has settled */
      idle = maps.event.addListenerOnce(map, 'idle', () => map.setTilt(lite ? 45 : 60));
    };

    const closeAll = (except) => {
      if (!except) clearLine();
      items.forEach((it) => { if (it.el !== except) it.el.classList.remove('is-open'); });
    };

    class Layer extends maps.OverlayView {
      onAdd() {
        root = document.createElement('div');
        root.className = 'lm-root';

        items = landmarks.map((lm) => {
          const type = ICONS[lm.type] ? lm.type : 'temple';
          const el = document.createElement('button');
          el.type = 'button';
          el.className = `lm lm--${type}${lm.color ? ' lm--own' : ''}${lm.below ? ' lm--below' : ''}`;
          if (lm.color) el.style.setProperty('--lm', lm.color);
          el.setAttribute('aria-label', lm.name);
          el.title = '';   // the label is the tooltip; no native one on top
          el.innerHTML = '<span class="lm-pulse"></span><span class="lm-pulse"></span>'
            + `<span class="lm-pin">${ICONS[type]}</span><span class="lm-label"></span>`;
          /* textContent, never innerHTML, for the name */
          const label = el.querySelector('.lm-label');
          label.textContent = lm.name;
          const d = dist(lm);
          if (d != null) {
            const small = document.createElement('span');
            small.className = 'lm-dist';
            small.textContent = `${formatDistance(d)} from layout`;
            label.appendChild(small);
            el.setAttribute('aria-label', `${lm.name}, ${formatDistance(d)} from layout`);
          }

          /* a tap shows the name (phones have no hover); a second tap,
             or a tap anywhere else, hides it */
          el.addEventListener('click', (e) => {
            e.stopPropagation();
            const open = !el.classList.contains('is-open');
            closeAll(el);
            clearLine();
            el.classList.toggle('is-open', open);
            if (open) showLine(lm);
          });

          /* the map must not pan, zoom or click through a pin */
          if (maps.OverlayView.preventMapHitsAndGesturesFrom) {
            maps.OverlayView.preventMapHitsAndGesturesFrom(el);
          }

          root.appendChild(el);
          return { el, ll: new maps.LatLng(lm.lat, lm.lng), x: NaN, y: NaN };
        });

        this.getPanes().floatPane.appendChild(root);
      }

      draw() {
        const proj = this.getProjection();
        if (!proj || !root) return;
        root.style.display = layerRef.visible === false ? 'none' : '';
        for (let i = 0; i < items.length; i += 1) {
          const it = items[i];
          const p = proj.fromLatLngToDivPixel(it.ll);
          if (!p) continue;
          /* written only when the pin actually moved */
          const x = Math.round(p.x * 10) / 10;
          const y = Math.round(p.y * 10) / 10;
          if (x !== it.x || y !== it.y) {
            it.x = x;
            it.y = y;
            it.el.style.transform = `translate(${x}px, ${y}px)`;
          }
        }
      }

      onRemove() {
        if (root && root.parentNode) root.parentNode.removeChild(root);
        root = null;
        items = [];
      }
    }

    const layer = new Layer();
    layerRef.current = layer;
    layer.setMap(map);

    /* a tap anywhere off a pin hides any open name */
    const onDocClick = (e) => {
      if (!e.target.closest || !e.target.closest('.lm')) closeAll(null);
    };
    document.addEventListener('click', onDocClick, true);

    return () => {
      document.removeEventListener('click', onDocClick, true);
      clearLine();
      layer.setMap(null);
      layerRef.current = null;
    };
  }, [maps, map, landmarks, oLat, oLng]);

  /* show / hide without rebuilding anything */
  useEffect(() => {
    layerRef.visible = visible;
    if (layerRef.current) layerRef.current.draw();
  }, [visible]);

  return null;
}