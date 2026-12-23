// import { useCallback, useEffect, useRef, useState } from 'react';
// import { clamp } from '../lib/units';

// /* =====================================================================
//    useMapZoom — every zoom behaviour of the plan map, in one place.

//      zoomAtPlot(z)      the ONLY way the zoom changes while a plot is up;
//                         keeps the plot under the fingers (via pickFrame)
//      nudgeZoom(d)       one eased step — the + / − buttons, double-tap
//      calibrateFill()    after a flight: MEASURES the plot on screen and
//                         zooms until it fills `fillTarget` of the view
//      handleDoubleTap(e) call from a tap; true = it was a double-tap
//      touch pinch        document capture phase, works anywhere on screen
//      wheel / trackpad   eased glide to a target, non-passive on the view
//      deep zoom          swaps satellite → plain map where the photo runs
//                         out, and back when you zoom out (syncDeepZoom)
//      debug readout      `dbg` string when `debug` is on

//    NO FLICKER: nothing here calls setState during a gesture (the debug
//    readout is the only state, and only when `debug` is on). Every frame
//    is a camera move and nothing else.
//    ===================================================================== */

// /* How far a pinch travels. 1.0 is one-to-one with the fingers. */
// export const PINCH_GAIN = 1.8;

// /* One press of + / −, in zoom levels, and how long it takes. */
// export const ZOOM_STEP = 0.75;
// export const ZOOM_STEP_MS = 220;

// /* Two taps closer than this, on the same spot, are a double-tap. */
// export const DOUBLE_TAP_MS = 300;
// export const DOUBLE_TAP_PX = 24;

// /* Wheel: zoom levels per px of delta (ctrl = trackpad pinch), the most
//    one event may push, and how much of the gap each frame closes. */
// const WHEEL_GAIN = 0.004;
// const WHEEL_GAIN_PINCH = 0.012;
// const WHEEL_MAX_PUSH = 0.7;
// const WHEEL_EASE = 0.22;

// /* How long after the measured fit lands before measuring again, once
//    the background has been swapped for a deeper one. */
// const DEEPEN_RETRY_MS = 150;
// const CALIBRATE_MS = 260;

// const easeOut = (t) => 1 - (1 - t) ** 3;

// const reducedMotion = () => {
//   if (typeof window === 'undefined' || !window.matchMedia) return false;
//   try {
//     return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
//   } catch (err) {
//     return false;
//   }
// };

// /**
//  * @param {object} o
//  * @param {object} o.mapRef      ref to the google.maps.Map
//  * @param {object} o.viewRef     ref to the visible map viewport
//  * @param {*}      o.selected    the picked plot name, or null
//  * @param {object} o.selRef      ref mirroring `selected`
//  * @param {object} o.camRef      CSS camera ref ({ spin, tilt })
//  * @param {object} o.maps        the google.maps namespace
//  * @param {object} o.overlayRef  OverlayView ref, redrawn after a zoom
//  * @param {Function} o.pickFrame (name, z) => ({ z, aim }) | null
//  * @param {object} o.inset       { left, right, top, bottom } px of chrome
//  * @param {object} o.flyRef      shared rAF ref for camera animations
//  * @param {object} o.flyingRef   shared "camera is animating" flag
//  * @param {object} [o.touched]   ref stamped with Date.now() on a hand zoom
//  * @param {object} [o.options]
//  *   minZoom, maxZoom, pickZoom (fixed pick zoom or null), fillTarget,
//  *   maxReserveShare, deepZoomRoadmap, debug
//  */
// export function useMapZoom({
//   mapRef,
//   viewRef,
//   selected,
//   selRef,
//   camRef,
//   maps,
//   overlayRef,
//   pickFrame,
//   inset,
//   flyRef,
//   flyingRef,
//   touched,
//   options = {},
// }) {
//   const {
//     minZoom = 17,
//     maxZoom = 24,
//     pickZoom = null,
//     fillTarget = 0.85,
//     maxReserveShare = 0.35,
//     deepZoomRoadmap = true,
//     debug = false,
//   } = options;

//   /* Set the moment the user pinches, wheels or presses a zoom. From then
//      on the plot is framed the way THEY left it; no automatic re-fit takes
//      it back. Cleared on the next pick. */
//   const manualZoomRef = useRef(false);

//   const wheelTargetRef = useRef(null);
//   const wheelRafRef = useRef(0);
//   const tapRef = useRef(null);

//   /* deep zoom: the map type to put back, the deepest satellite zoom at
//      the pick, and when the last zoom-IN was asked for */
//   const prevMapTypeRef = useRef(null);
//   const imgMaxNumRef = useRef(null);
//   const zoomInAskRef = useRef(0);

//   /* debug readout */
//   const reqZRef = useRef(null);
//   const imgMaxRef = useRef('?');
//   const [dbg, setDbg] = useState('');

//   /* latest values, so the exposed functions can stay stable */
//   const live = useRef({});
//   live.current = { pickFrame, inset, maps };

//   const redraw = useCallback(() => {
//     if (overlayRef.current) overlayRef.current.draw();
//   }, [overlayRef]);

//   const stamp = useCallback(() => {
//     if (touched) touched.current = Date.now();
//   }, [touched]);

//   /* The flight is the user's the moment they touch anything. */
//   const stopFly = useCallback(() => {
//     cancelAnimationFrame(flyRef.current);
//     cancelAnimationFrame(wheelRafRef.current);
//     wheelTargetRef.current = null;
//     flyingRef.current = false;
//   }, [flyRef, flyingRef]);

//   /* ---------------------------------------------------------------
//      Zooming ABOUT THE PLOT. moveCamera({ zoom }) holds the map CENTRE
//      still, and the centre is not the plot, so the plot drifted off the
//      screen on a zoom-in. Re-aim at the plot on every step instead.
//   --------------------------------------------------------------- */
//   const zoomAtPlot = useCallback((z) => {
//     const m = mapRef.current;
//     if (!m) return;
//     if (z > (m.getZoom() || 0) + 0.0005) zoomInAskRef.current = Date.now();
//     const pf = live.current.pickFrame;
//     const f = pf ? pf(selRef.current, z) : null;
//     if (!f) {
//       const zz = clamp(z, minZoom, maxZoom);
//       if (typeof m.moveCamera === 'function') m.moveCamera({ zoom: zz });
//       else m.setZoom(zz);
//       return;
//     }
//     if (typeof m.moveCamera === 'function') m.moveCamera({ zoom: f.z, center: f.aim });
//     else { m.setZoom(f.z); m.setCenter(f.aim); }
//   }, [mapRef, selRef, minZoom, maxZoom]);

//   /* ---------------------------------------------------------------
//      Call when a flight starts: the zoom it asked for (debug readout)
//      and a question to Google about how deep the satellite goes here.
//   --------------------------------------------------------------- */
//   const beginPick = useCallback((aim, zAsked) => {
//     reqZRef.current = zAsked;
//     const g = live.current.maps;
//     try {
//       if (g && g.MaxZoomService && aim) {
//         new g.MaxZoomService().getMaxZoomAtLatLng(
//           new g.LatLng(aim.lat, aim.lng),
//           (res) => { if (res && res.status === 'OK') imgMaxNumRef.current = res.zoom; },
//         );
//       }
//     } catch (err) { /* calibrateFill's clamp check covers it */ }
//   }, []);

//   /* a flight frame that zooms in counts as pushing in */
//   const noteZoomIn = useCallback(() => { zoomInAskRef.current = Date.now(); }, []);

//   /* ---------------------------------------------------------------
//      FILL THE SCREEN, MEASURED. pickFrame estimates; this measures the
//      plot's real box on screen and corrects the zoom. Flat view only,
//      never against a zoom the user chose by hand.
//   --------------------------------------------------------------- */
//   const calibrateRef = useRef(() => {});
//   const calibrateFill = useCallback(() => {
//     const m = mapRef.current;
//     const el = viewRef.current;
//     const name = selRef.current;
//     if (!m || !el || !name || manualZoomRef.current) return;
//     if (camRef.current.tilt > 0.02 || flyingRef.current) return;

//     let node = null;
//     try {
//       const sel = window.CSS && CSS.escape ? CSS.escape(name) : name;
//       node = document.querySelector(`[data-plot="${sel}"]`);
//     } catch (err) {
//       return;
//     }
//     if (!node) return;
//     const r = node.getBoundingClientRect();
//     if (r.width < 4 || r.height < 4) return;

//     if (debug) {
//       try {
//         const g = live.current.maps;
//         const c = m.getCenter();
//         if (g && g.MaxZoomService && c) {
//           new g.MaxZoomService().getMaxZoomAtLatLng(c, (res) => {
//             imgMaxRef.current = res && res.status === 'OK' ? String(res.zoom) : 'n/a';
//           });
//         }
//       } catch (err) { /* debug only */ }
//       setDbg(
//         `asked ${reqZRef.current == null ? '?' : reqZRef.current.toFixed(2)}`
//         + ` got ${(m.getZoom() || 0).toFixed(2)}`
//         + ` | ${m.getMapTypeId()}`
//         + ` | fill ${Math.round((r.width / el.clientWidth) * 100)}%w`
//         + ` | imagery max ${imgMaxRef.current}`,
//       );
//     }

//     const ins = live.current.inset || {};
//     const iw = (ins.left || 0) + (ins.right || 0);
//     const ih = (ins.top || 0) + (ins.bottom || 0);
//     const availW = Math.max(el.clientWidth - Math.min(iw, el.clientWidth * maxReserveShare), 160);
//     const availH = Math.max(el.clientHeight - Math.min(ih, el.clientHeight * maxReserveShare), 160);
//     const k = Math.min((availW * fillTarget) / r.width, (availH * fillTarget) / r.height);

//     const z0 = m.getZoom() || 18;
//     const dz = pickZoom != null ? pickZoom - z0 : Math.log2(k);
//     if (!Number.isFinite(dz) || Math.abs(dz) < 0.03) return;

//     const z1 = clamp(z0 + dz, minZoom, maxZoom);
//     if (Math.abs(z1 - z0) < 0.02) return;

//     /* Google clamped us: the satellite has nothing deeper here. Swap in
//        the plain map once, then measure and correct again. */
//     const deepen = (target) => {
//       if (!deepZoomRoadmap || prevMapTypeRef.current) return;
//       if ((m.getZoom() || 0) >= target - 0.25) return;
//       prevMapTypeRef.current = m.getMapTypeId() || 'hybrid';
//       m.setMapTypeId('roadmap');
//       setTimeout(() => { if (selRef.current) calibrateRef.current(); }, DEEPEN_RETRY_MS);
//     };

//     const ms = reducedMotion() ? 1 : CALIBRATE_MS;
//     flyingRef.current = true;
//     const t0 = performance.now();
//     const step = (now) => {
//       const t = easeOut(Math.min(1, (now - t0) / ms));
//       zoomAtPlot(z0 + (z1 - z0) * t);
//       if (t < 1) {
//         flyRef.current = requestAnimationFrame(step);
//       } else {
//         flyingRef.current = false;
//         redraw();
//         deepen(z1);
//       }
//     };
//     flyRef.current = requestAnimationFrame(step);
//   }, [
//     mapRef, viewRef, selRef, camRef, flyRef, flyingRef, zoomAtPlot, redraw,
//     debug, maxReserveShare, fillTarget, pickZoom, minZoom, maxZoom, deepZoomRoadmap,
//   ]);
//   calibrateRef.current = calibrateFill;

//   /* Stable for callers that capture it once (flyTo's landing). */
//   const calibrate = useCallback(() => calibrateRef.current(), []);

//   /* ---------------------------------------------------------------
//      Satellite → plain map exactly where the photo runs out, and back
//      when you zoom out below it. Call once per frame from the camera
//      loop. Cheap: a few getters and, at most, one setMapTypeId.
//   --------------------------------------------------------------- */
//   const syncDeepZoom = useCallback((map) => {
//     if (!deepZoomRoadmap || !selRef.current || imgMaxNumRef.current == null) return;
//     const lim = imgMaxNumRef.current;
//     const zNow = map.getZoom() || 0;
//     const type = map.getMapTypeId();
//     const pushing = Date.now() - zoomInAskRef.current < 400;
//     if (type !== 'roadmap' && pushing && zNow >= lim - 0.05) {
//       prevMapTypeRef.current = prevMapTypeRef.current || type || 'hybrid';
//       map.setMapTypeId('roadmap');
//     } else if (type === 'roadmap' && prevMapTypeRef.current && !pushing && zNow < lim - 0.2) {
//       map.setMapTypeId(prevMapTypeRef.current);
//       prevMapTypeRef.current = null;
//     }
//   }, [deepZoomRoadmap, selRef]);

//   /* One eased step: + / −, or a double-tap. */
//   const nudgeZoom = useCallback((d) => {
//     const m = mapRef.current;
//     if (!m || !selRef.current) return;
//     stopFly();
//     manualZoomRef.current = true;
//     const z0 = m.getZoom() || 18;
//     const z1 = clamp(z0 + d, minZoom, maxZoom);
//     if (Math.abs(z1 - z0) < 0.01) return;

//     const ms = reducedMotion() ? 1 : ZOOM_STEP_MS;
//     flyingRef.current = true;
//     const t0 = performance.now();
//     const step = (now) => {
//       const t = easeOut(Math.min(1, (now - t0) / ms));
//       zoomAtPlot(z0 + (z1 - z0) * t);
//       if (t < 1) {
//         flyRef.current = requestAnimationFrame(step);
//       } else {
//         flyingRef.current = false;
//         redraw();
//       }
//     };
//     flyRef.current = requestAnimationFrame(step);
//   }, [mapRef, selRef, stopFly, zoomAtPlot, redraw, flyRef, flyingRef, minZoom, maxZoom]);

//   /* Call from a real tap. True = it was the second tap of a double-tap,
//      and the view has zoomed in; skip the normal tap. */
//   const handleDoubleTap = useCallback((e) => {
//     const now = Date.now();
//     const last = tapRef.current;
//     tapRef.current = { x: e.clientX, y: e.clientY, t: now };
//     if (last && now - last.t < DOUBLE_TAP_MS
//       && Math.hypot(e.clientX - last.x, e.clientY - last.y) < DOUBLE_TAP_PX) {
//       tapRef.current = null;
//       nudgeZoom(ZOOM_STEP);
//       return true;
//     }
//     return false;
//   }, [nudgeZoom]);

//   /* A pinch ended: its last finger must not count as a first tap. */
//   const resetTap = useCallback(() => { tapRef.current = null; }, []);

//   /* ── a pick closed: satellite back, fresh state for the next one ── */
//   useEffect(() => {
//     if (selected) return;
//     manualZoomRef.current = false;
//     imgMaxNumRef.current = null;
//     const m = mapRef.current;
//     if (prevMapTypeRef.current && m) {
//       m.setMapTypeId(prevMapTypeRef.current);
//       prevMapTypeRef.current = null;
//     }
//   }, [selected, mapRef]);

//   /* ---------------------------------------------------------------
//      THE PINCH, on the DOCUMENT, capture phase — so a two-finger pinch
//      ANYWHERE on screen zooms the raised plot, even with a finger on
//      the quotation sheet. `touchmove` and Safari's gesture events are
//      cancelled so the browser never zooms the page instead.
//      Only bound while a plot is raised.
//   --------------------------------------------------------------- */
//   useEffect(() => {
//     if (!selected) return undefined;

//     const pts = new Map();
//     let start = null;

//     const onDown = (e) => {
//       if (e.pointerType !== 'touch') return;
//       pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
//       if (pts.size === 2) {
//         const [p, q] = [...pts.values()];
//         start = {
//           dist: Math.max(1, Math.hypot(q.x - p.x, q.y - p.y)),
//           zoom: mapRef.current?.getZoom?.() || 18,
//         };
//         stopFly();
//       }
//     };
//     const onMove = (e) => {
//       if (!pts.has(e.pointerId)) return;
//       pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
//       if (pts.size < 2 || !start) return;
//       const [p, q] = [...pts.values()];
//       const dist = Math.max(1, Math.hypot(q.x - p.x, q.y - p.y));
//       manualZoomRef.current = true;
//       zoomAtPlot(start.zoom + Math.log2(dist / start.dist) * PINCH_GAIN);
//       stamp();
//     };
//     const onUp = (e) => {
//       pts.delete(e.pointerId);
//       if (pts.size < 2) start = null;
//     };
//     const onTouchMove = (e) => {
//       if (e.touches && e.touches.length >= 2 && e.cancelable) e.preventDefault();
//     };
//     const onGesture = (e) => { if (e.cancelable) e.preventDefault(); };

//     const cap = { capture: true };
//     const active = { capture: true, passive: false };
//     document.addEventListener('pointerdown', onDown, cap);
//     document.addEventListener('pointermove', onMove, cap);
//     document.addEventListener('pointerup', onUp, cap);
//     document.addEventListener('pointercancel', onUp, cap);
//     document.addEventListener('touchmove', onTouchMove, active);
//     document.addEventListener('gesturestart', onGesture, active);
//     document.addEventListener('gesturechange', onGesture, active);
//     return () => {
//       document.removeEventListener('pointerdown', onDown, cap);
//       document.removeEventListener('pointermove', onMove, cap);
//       document.removeEventListener('pointerup', onUp, cap);
//       document.removeEventListener('pointercancel', onUp, cap);
//       document.removeEventListener('touchmove', onTouchMove, active);
//       document.removeEventListener('gesturestart', onGesture, active);
//       document.removeEventListener('gesturechange', onGesture, active);
//     };
//   }, [selected, mapRef, zoomAtPlot, stopFly, stamp]);

//   /* ---------------------------------------------------------------
//      WHEEL / TRACKPAD. Each notch moves a TARGET; a loop eases the zoom
//      toward it. Stops by itself if Google refuses to go deeper.
//      Bound non-passive on the viewport — React's own onWheel is passive,
//      so preventDefault there is ignored and the page scrolls instead.
//   --------------------------------------------------------------- */
//   useEffect(() => {
//     const el = viewRef.current;
//     if (!el || !selected) return undefined;

//     const onWheel = (e) => {
//       const m = mapRef.current;
//       if (!m) return;
//       e.preventDefault();

//       const unit = e.deltaMode === 1 ? 16 : 1;
//       const base = wheelTargetRef.current != null ? wheelTargetRef.current : (m.getZoom() || 18);
//       const gain = e.ctrlKey ? WHEEL_GAIN_PINCH : WHEEL_GAIN;
//       const push = clamp(-e.deltaY * unit * gain, -WHEEL_MAX_PUSH, WHEEL_MAX_PUSH);
//       const target = clamp(base + push, minZoom, maxZoom);

//       stopFly();
//       manualZoomRef.current = true;
//       wheelTargetRef.current = target;

//       let last = null;
//       let still = 0;
//       const tick = () => {
//         const mm = mapRef.current;
//         const tgt = wheelTargetRef.current;
//         if (!mm || tgt == null || !selRef.current) { wheelTargetRef.current = null; return; }
//         const cur = mm.getZoom() || 18;
//         const d = tgt - cur;
//         still = last != null && Math.abs(cur - last) < 0.0005 ? still + 1 : 0;
//         last = cur;
//         if (Math.abs(d) < 0.004 || still > 8) {
//           if (Math.abs(d) < 0.004) zoomAtPlot(tgt);
//           wheelTargetRef.current = null;
//           return;
//         }
//         zoomAtPlot(cur + d * WHEEL_EASE);
//         wheelRafRef.current = requestAnimationFrame(tick);
//       };
//       wheelRafRef.current = requestAnimationFrame(tick);
//     };

//     el.addEventListener('wheel', onWheel, { passive: false });
//     return () => el.removeEventListener('wheel', onWheel);
//   }, [selected, viewRef, mapRef, selRef, stopFly, zoomAtPlot, minZoom, maxZoom]);

//   useEffect(() => () => cancelAnimationFrame(wheelRafRef.current), []);

//   return {
//     manualZoomRef,
//     dbg,

//     zoomAtPlot,
//     nudgeZoom,
//     stopFly,
//     calibrate,
//     beginPick,
//     noteZoomIn,
//     syncDeepZoom,
//     handleDoubleTap,
//     resetTap,
//   };
// }

// export default useMapZoom;





import { useCallback, useEffect, useRef, useState } from 'react';
import { clamp } from '../lib/units';

/* =====================================================================
   useMapZoom — every zoom behaviour of the plan map, in one place.

     zoomAtPlot(z)      the ONLY way the zoom changes while a plot is up;
                        keeps the plot under the fingers (via pickFrame)
     nudgeZoom(d)       one eased step — the + / − buttons, double-tap
     calibrateFill()    after a flight: MEASURES the plot on screen and
                        zooms until it fills `fillTarget` of the view
     handleDoubleTap(e) call from a tap; true = it was a double-tap
     touch pinch        document capture phase, works anywhere on screen
     wheel / trackpad   eased glide to a target, non-passive on the view
     deep zoom          swaps satellite → plain map where the photo runs
                        out, and back when you zoom out (syncDeepZoom)
     debug readout      `dbg` string when `debug` is on

   NO FLICKER: nothing here calls setState during a gesture (the debug
   readout is the only state, and only when `debug` is on). Every frame
   is a camera move and nothing else.
   ===================================================================== */

/* How far a pinch travels. 1.0 is one-to-one with the fingers. */
export const PINCH_GAIN = 1.8;

/* One press of + / −, in zoom levels, and how long it takes. */
export const ZOOM_STEP = 0.75;
export const ZOOM_STEP_MS = 220;

/* Two taps closer than this, on the same spot, are a double-tap. */
export const DOUBLE_TAP_MS = 300;
export const DOUBLE_TAP_PX = 24;

/* Wheel: zoom levels per px of delta (ctrl = trackpad pinch), the most
   one event may push, and how much of the gap each frame closes. */
const WHEEL_GAIN = 0.004;
const WHEEL_GAIN_PINCH = 0.012;
const WHEEL_MAX_PUSH = 0.7;
const WHEEL_EASE = 0.22;

/* How long after the measured fit lands before measuring again, once
   the background has been swapped for a deeper one. */
const DEEPEN_RETRY_MS = 150;
const CALIBRATE_MS = 260;

const easeOut = (t) => 1 - (1 - t) ** 3;

const reducedMotion = () => {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (err) {
    return false;
  }
};

/**
 * @param {object} o
 * @param {object} o.mapRef      ref to the google.maps.Map
 * @param {object} o.viewRef     ref to the visible map viewport
 * @param {*}      o.selected    the picked plot name, or null
 * @param {object} o.selRef      ref mirroring `selected`
 * @param {object} o.camRef      CSS camera ref ({ spin, tilt })
 * @param {object} o.maps        the google.maps namespace
 * @param {object} o.overlayRef  OverlayView ref, redrawn after a zoom
 * @param {Function} o.pickFrame (name, z) => ({ z, aim }) | null
 * @param {object} o.inset       { left, right, top, bottom } px of chrome
 * @param {object} o.flyRef      shared rAF ref for camera animations
 * @param {object} o.flyingRef   shared "camera is animating" flag
 * @param {object} [o.touched]   ref stamped with Date.now() on a hand zoom
 * @param {object} [o.options]
 *   minZoom, maxZoom, pickZoom (fixed pick zoom or null), fillTarget,
 *   maxReserveShare, deepZoomRoadmap, debug
 */
export function useMapZoom({
  mapRef,
  viewRef,
  selected,
  selRef,
  camRef,
  maps,
  overlayRef,
  pickFrame,
  inset,
  flyRef,
  flyingRef,
  touched,
  options = {},
}) {
  const {
    minZoom = 17,
    maxZoom = 24,
    pickZoom = null,
    fillTarget = 0.85,
    maxReserveShare = 0.35,
    deepZoomRoadmap = true,
    debug = false,
  } = options;

  /* Set the moment the user pinches, wheels or presses a zoom. From then
     on the plot is framed the way THEY left it; no automatic re-fit takes
     it back. Cleared on the next pick. */
  const manualZoomRef = useRef(false);

  const wheelTargetRef = useRef(null);
  const wheelRafRef = useRef(0);
  const tapRef = useRef(null);

  /* deep zoom: the map type to put back, the deepest satellite zoom at
     the pick, and when the last zoom-IN was asked for */
  const prevMapTypeRef = useRef(null);
  const imgMaxNumRef = useRef(null);
  const zoomInAskRef = useRef(0);

  /* debug readout */
  const reqZRef = useRef(null);
  const imgMaxRef = useRef('?');
  const [dbg, setDbg] = useState('');

  /* latest values, so the exposed functions can stay stable */
  const live = useRef({});
  live.current = { pickFrame, inset, maps };

  const redraw = useCallback(() => {
    if (overlayRef.current) overlayRef.current.draw();
  }, [overlayRef]);

  const stamp = useCallback(() => {
    if (touched) touched.current = Date.now();
  }, [touched]);

  /* The flight is the user's the moment they touch anything. */
  const stopFly = useCallback(() => {
    cancelAnimationFrame(flyRef.current);
    cancelAnimationFrame(wheelRafRef.current);
    wheelTargetRef.current = null;
    flyingRef.current = false;
  }, [flyRef, flyingRef]);

  /* ---------------------------------------------------------------
     Zooming ABOUT THE PLOT. moveCamera({ zoom }) holds the map CENTRE
     still, and the centre is not the plot, so the plot drifted off the
     screen on a zoom-in. Re-aim at the plot on every step instead.
  --------------------------------------------------------------- */
  const zoomAtPlot = useCallback((z) => {
    const m = mapRef.current;
    if (!m) return;
    if (z > (m.getZoom() || 0) + 0.0005) zoomInAskRef.current = Date.now();
    const pf = live.current.pickFrame;
    const f = pf ? pf(selRef.current, z) : null;
    if (!f) {
      const zz = clamp(z, minZoom, maxZoom);
      if (typeof m.moveCamera === 'function') m.moveCamera({ zoom: zz });
      else m.setZoom(zz);
      return;
    }
    if (typeof m.moveCamera === 'function') m.moveCamera({ zoom: f.z, center: f.aim });
    else { m.setZoom(f.z); m.setCenter(f.aim); }
  }, [mapRef, selRef, minZoom, maxZoom]);

  /* ---------------------------------------------------------------
     Call when a flight starts: the zoom it asked for (debug readout)
     and a question to Google about how deep the satellite goes here.
  --------------------------------------------------------------- */
  const beginPick = useCallback((aim, zAsked) => {
    reqZRef.current = zAsked;
    const g = live.current.maps;
    try {
      if (g && g.MaxZoomService && aim) {
        new g.MaxZoomService().getMaxZoomAtLatLng(
          new g.LatLng(aim.lat, aim.lng),
          (res) => { if (res && res.status === 'OK') imgMaxNumRef.current = res.zoom; },
        );
      }
    } catch (err) { /* calibrateFill's clamp check covers it */ }
  }, []);

  /* a flight frame that zooms in counts as pushing in */
  const noteZoomIn = useCallback(() => { zoomInAskRef.current = Date.now(); }, []);

  /* ---------------------------------------------------------------
     FILL THE SCREEN, MEASURED. pickFrame estimates; this measures the
     plot's real box on screen and corrects the zoom. Flat view only,
     never against a zoom the user chose by hand.
  --------------------------------------------------------------- */
  const calibrateRef = useRef(() => {});
  const calibrateFill = useCallback(() => {
    const m = mapRef.current;
    const el = viewRef.current;
    const name = selRef.current;
    if (!m || !el || !name || manualZoomRef.current) return;
    if (camRef.current.tilt > 0.02 || flyingRef.current) return;

    /* The plot AND its dimension figures (DimensionOverlay marks them
       data-dims-for). Fitting the plot alone left the outer figures —
       like plot 55's 4.15 m — cut off at the screen edge. */
    let r = null;
    try {
      const sel = window.CSS && CSS.escape ? CSS.escape(name) : name;
      const nodes = [
        document.querySelector(`[data-plot="${sel}"]`),
        document.querySelector(`[data-dims-for="${sel}"]`),
      ].filter(Boolean);
      nodes.forEach((nd) => {
        const b = nd.getBoundingClientRect();
        if (b.width < 1 || b.height < 1) return;
        r = r
          ? {
            left: Math.min(r.left, b.left),
            top: Math.min(r.top, b.top),
            right: Math.max(r.right, b.right),
            bottom: Math.max(r.bottom, b.bottom),
          }
          : { left: b.left, top: b.top, right: b.right, bottom: b.bottom };
      });
    } catch (err) {
      return;
    }
    if (!r) return;
    r.width = r.right - r.left;
    r.height = r.bottom - r.top;
    if (r.width < 4 || r.height < 4) return;

    if (debug) {
      try {
        const g = live.current.maps;
        const c = m.getCenter();
        if (g && g.MaxZoomService && c) {
          new g.MaxZoomService().getMaxZoomAtLatLng(c, (res) => {
            imgMaxRef.current = res && res.status === 'OK' ? String(res.zoom) : 'n/a';
          });
        }
      } catch (err) { /* debug only */ }
      setDbg(
        `asked ${reqZRef.current == null ? '?' : reqZRef.current.toFixed(2)}`
        + ` got ${(m.getZoom() || 0).toFixed(2)}`
        + ` | ${m.getMapTypeId()}`
        + ` | fill ${Math.round((r.width / el.clientWidth) * 100)}%w`
        + ` | imagery max ${imgMaxRef.current}`,
      );
    }

    const ins = live.current.inset || {};
    const iw = (ins.left || 0) + (ins.right || 0);
    const ih = (ins.top || 0) + (ins.bottom || 0);
    const availW = Math.max(el.clientWidth - Math.min(iw, el.clientWidth * maxReserveShare), 160);
    const availH = Math.max(el.clientHeight - Math.min(ih, el.clientHeight * maxReserveShare), 160);
    const k = Math.min((availW * fillTarget) / r.width, (availH * fillTarget) / r.height);

    const z0 = m.getZoom() || 18;
    const dz = pickZoom != null ? pickZoom - z0 : Math.log2(k);
    if (!Number.isFinite(dz) || Math.abs(dz) < 0.03) return;

    const z1 = clamp(z0 + dz, minZoom, maxZoom);
    if (Math.abs(z1 - z0) < 0.02) return;

    /* Google clamped us: the satellite has nothing deeper here. Swap in
       the plain map once, then measure and correct again. */
    const deepen = (target) => {
      if (!deepZoomRoadmap || prevMapTypeRef.current) return;
      if ((m.getZoom() || 0) >= target - 0.25) return;
      prevMapTypeRef.current = m.getMapTypeId() || 'hybrid';
      m.setMapTypeId('roadmap');
      setTimeout(() => { if (selRef.current) calibrateRef.current(); }, DEEPEN_RETRY_MS);
    };

    const ms = reducedMotion() ? 1 : CALIBRATE_MS;
    flyingRef.current = true;
    const t0 = performance.now();
    const step = (now) => {
      const t = easeOut(Math.min(1, (now - t0) / ms));
      zoomAtPlot(z0 + (z1 - z0) * t);
      if (t < 1) {
        flyRef.current = requestAnimationFrame(step);
      } else {
        flyingRef.current = false;
        redraw();
        deepen(z1);
      }
    };
    flyRef.current = requestAnimationFrame(step);
  }, [
    mapRef, viewRef, selRef, camRef, flyRef, flyingRef, zoomAtPlot, redraw,
    debug, maxReserveShare, fillTarget, pickZoom, minZoom, maxZoom, deepZoomRoadmap,
  ]);
  calibrateRef.current = calibrateFill;

  /* Stable for callers that capture it once (flyTo's landing). */
  const calibrate = useCallback(() => calibrateRef.current(), []);

  /* ---------------------------------------------------------------
     Satellite → plain map exactly where the photo runs out, and back
     when you zoom out below it. Call once per frame from the camera
     loop. Cheap: a few getters and, at most, one setMapTypeId.
  --------------------------------------------------------------- */
  const syncDeepZoom = useCallback((map) => {
    if (!deepZoomRoadmap || !selRef.current || imgMaxNumRef.current == null) return;
    const lim = imgMaxNumRef.current;
    const zNow = map.getZoom() || 0;
    const type = map.getMapTypeId();
    const pushing = Date.now() - zoomInAskRef.current < 400;
    if (type !== 'roadmap' && pushing && zNow >= lim - 0.05) {
      prevMapTypeRef.current = prevMapTypeRef.current || type || 'hybrid';
      map.setMapTypeId('roadmap');
    } else if (type === 'roadmap' && prevMapTypeRef.current && !pushing && zNow < lim - 0.2) {
      map.setMapTypeId(prevMapTypeRef.current);
      prevMapTypeRef.current = null;
    }
  }, [deepZoomRoadmap, selRef]);

  /* One eased step: + / −, or a double-tap. */
  const nudgeZoom = useCallback((d) => {
    const m = mapRef.current;
    if (!m || !selRef.current) return;
    stopFly();
    manualZoomRef.current = true;
    const z0 = m.getZoom() || 18;
    const z1 = clamp(z0 + d, minZoom, maxZoom);
    if (Math.abs(z1 - z0) < 0.01) return;

    const ms = reducedMotion() ? 1 : ZOOM_STEP_MS;
    flyingRef.current = true;
    const t0 = performance.now();
    const step = (now) => {
      const t = easeOut(Math.min(1, (now - t0) / ms));
      zoomAtPlot(z0 + (z1 - z0) * t);
      if (t < 1) {
        flyRef.current = requestAnimationFrame(step);
      } else {
        flyingRef.current = false;
        redraw();
      }
    };
    flyRef.current = requestAnimationFrame(step);
  }, [mapRef, selRef, stopFly, zoomAtPlot, redraw, flyRef, flyingRef, minZoom, maxZoom]);

  /* Call from a real tap. True = it was the second tap of a double-tap,
     and the view has zoomed in; skip the normal tap. */
  const handleDoubleTap = useCallback((e) => {
    const now = Date.now();
    const last = tapRef.current;
    tapRef.current = { x: e.clientX, y: e.clientY, t: now };
    if (last && now - last.t < DOUBLE_TAP_MS
      && Math.hypot(e.clientX - last.x, e.clientY - last.y) < DOUBLE_TAP_PX) {
      tapRef.current = null;
      nudgeZoom(ZOOM_STEP);
      return true;
    }
    return false;
  }, [nudgeZoom]);

  /* A pinch ended: its last finger must not count as a first tap. */
  const resetTap = useCallback(() => { tapRef.current = null; }, []);

  /* ── a pick closed: satellite back, fresh state for the next one ── */
  useEffect(() => {
    if (selected) return;
    manualZoomRef.current = false;
    imgMaxNumRef.current = null;
    const m = mapRef.current;
    if (prevMapTypeRef.current && m) {
      m.setMapTypeId(prevMapTypeRef.current);
      prevMapTypeRef.current = null;
    }
  }, [selected, mapRef]);

  /* ---------------------------------------------------------------
     THE PINCH, on the DOCUMENT, capture phase — so a two-finger pinch
     ANYWHERE on screen zooms the raised plot, even with a finger on
     the quotation sheet. `touchmove` and Safari's gesture events are
     cancelled so the browser never zooms the page instead.
     Only bound while a plot is raised.
  --------------------------------------------------------------- */
  useEffect(() => {
    if (!selected) return undefined;

    const pts = new Map();
    let start = null;

    const onDown = (e) => {
      if (e.pointerType !== 'touch') return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) {
        const [p, q] = [...pts.values()];
        start = {
          dist: Math.max(1, Math.hypot(q.x - p.x, q.y - p.y)),
          zoom: mapRef.current?.getZoom?.() || 18,
        };
        stopFly();
      }
    };
    const onMove = (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size < 2 || !start) return;
      const [p, q] = [...pts.values()];
      const dist = Math.max(1, Math.hypot(q.x - p.x, q.y - p.y));
      manualZoomRef.current = true;
      zoomAtPlot(start.zoom + Math.log2(dist / start.dist) * PINCH_GAIN);
      stamp();
    };
    const onUp = (e) => {
      pts.delete(e.pointerId);
      if (pts.size < 2) start = null;
    };
    const onTouchMove = (e) => {
      if (e.touches && e.touches.length >= 2 && e.cancelable) e.preventDefault();
    };
    const onGesture = (e) => { if (e.cancelable) e.preventDefault(); };

    const cap = { capture: true };
    const active = { capture: true, passive: false };
    document.addEventListener('pointerdown', onDown, cap);
    document.addEventListener('pointermove', onMove, cap);
    document.addEventListener('pointerup', onUp, cap);
    document.addEventListener('pointercancel', onUp, cap);
    document.addEventListener('touchmove', onTouchMove, active);
    document.addEventListener('gesturestart', onGesture, active);
    document.addEventListener('gesturechange', onGesture, active);
    return () => {
      document.removeEventListener('pointerdown', onDown, cap);
      document.removeEventListener('pointermove', onMove, cap);
      document.removeEventListener('pointerup', onUp, cap);
      document.removeEventListener('pointercancel', onUp, cap);
      document.removeEventListener('touchmove', onTouchMove, active);
      document.removeEventListener('gesturestart', onGesture, active);
      document.removeEventListener('gesturechange', onGesture, active);
    };
  }, [selected, mapRef, zoomAtPlot, stopFly, stamp]);

  /* ---------------------------------------------------------------
     WHEEL / TRACKPAD. Each notch moves a TARGET; a loop eases the zoom
     toward it. Stops by itself if Google refuses to go deeper.
     Bound non-passive on the viewport — React's own onWheel is passive,
     so preventDefault there is ignored and the page scrolls instead.
  --------------------------------------------------------------- */
  useEffect(() => {
    const el = viewRef.current;
    if (!el || !selected) return undefined;

    const onWheel = (e) => {
      const m = mapRef.current;
      if (!m) return;
      e.preventDefault();

      const unit = e.deltaMode === 1 ? 16 : 1;
      const base = wheelTargetRef.current != null ? wheelTargetRef.current : (m.getZoom() || 18);
      const gain = e.ctrlKey ? WHEEL_GAIN_PINCH : WHEEL_GAIN;
      const push = clamp(-e.deltaY * unit * gain, -WHEEL_MAX_PUSH, WHEEL_MAX_PUSH);
      const target = clamp(base + push, minZoom, maxZoom);

      stopFly();
      manualZoomRef.current = true;
      wheelTargetRef.current = target;

      let last = null;
      let still = 0;
      const tick = () => {
        const mm = mapRef.current;
        const tgt = wheelTargetRef.current;
        if (!mm || tgt == null || !selRef.current) { wheelTargetRef.current = null; return; }
        const cur = mm.getZoom() || 18;
        const d = tgt - cur;
        still = last != null && Math.abs(cur - last) < 0.0005 ? still + 1 : 0;
        last = cur;
        if (Math.abs(d) < 0.004 || still > 8) {
          if (Math.abs(d) < 0.004) zoomAtPlot(tgt);
          wheelTargetRef.current = null;
          return;
        }
        zoomAtPlot(cur + d * WHEEL_EASE);
        wheelRafRef.current = requestAnimationFrame(tick);
      };
      wheelRafRef.current = requestAnimationFrame(tick);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [selected, viewRef, mapRef, selRef, stopFly, zoomAtPlot, minZoom, maxZoom]);

  useEffect(() => () => cancelAnimationFrame(wheelRafRef.current), []);

  return {
    manualZoomRef,
    dbg,

    zoomAtPlot,
    nudgeZoom,
    stopFly,
    calibrate,
    beginPick,
    noteZoomIn,
    syncDeepZoom,
    handleDoubleTap,
    resetTap,
  };
}

export default useMapZoom;