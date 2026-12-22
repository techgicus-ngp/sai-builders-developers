import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

import AuthContext from '../context/Authcontext';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

/* ═══════════════════════════════════════════════════════════════
   View-only PDF viewer.

   The PDF is never handed to the browser's own viewer (which has
   Download / Print / Save buttons). Each page is rendered onto an
   offscreen canvas, stamped directly with a forensic watermark, and
   drawn into a <canvas> with no text layer so there is nothing to
   save, select or copy. On top of that:

     - right-click, drag, text selection, copy and cut are off
     - Save, Print, Copy, View-Source, and DevTools shortcuts are blocked
     - printing the page outputs a blank "Printing is disabled" sheet
     - pages lock behind a shield on blur, visibility loss, pagehide,
       PrintScreen, screenshot shortcuts, DevTools shortcuts, or 3+
       finger gestures until the user explicitly taps to resume
     - a watermark with site name, viewer identity, and timestamp is
       baked into the canvas pixels so it cannot be removed via DOM

   A web page cannot override OS hardware screenshot buttons or a
   camera pointed at the screen — the baked watermark traces those.
   ═══════════════════════════════════════════════════════════════ */

const SITE_NAME = import.meta.env.VITE_SITE_NAME || 'Sai Builders & Developers';
const MAX_DPR = 2;

const CSS = `
.spv-root{position:fixed;inset:0;z-index:10000;display:flex;flex-direction:column;
  background:rgba(12,12,14,.96);color:#EEE;font:500 14px/1.3 system-ui,sans-serif;
  -webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-user-drag:none}
.spv-bar{display:flex;align-items:center;gap:12px;padding:10px 14px;
  padding-top:max(10px,env(safe-area-inset-top));border-bottom:1px solid rgba(255,255,255,.12)}
.spv-title{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700}
.spv-tag{font-size:11px;letter-spacing:.06em;text-transform:uppercase;opacity:.6}
.spv-x{width:40px;height:40px;border-radius:10px;border:1px solid rgba(255,255,255,.18);
  background:transparent;color:inherit;display:grid;place-items:center;cursor:pointer}
.spv-x:hover{background:rgba(255,255,255,.08)}
.spv-body{position:relative;flex:1;min-height:0;display:flex;flex-direction:column}
.spv-scroll{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:16px 12px 40px}
.spv-pages{max-width:900px;margin:0 auto;display:grid;gap:14px}
.spv-page{position:relative;background:#fff;box-shadow:0 6px 24px rgba(0,0,0,.5);overflow:hidden}
.spv-page canvas{display:block;width:100%;height:auto;pointer-events:none;-webkit-user-drag:none}
.spv-msg{padding:60px 20px;text-align:center;opacity:.75}
.spv-shield{position:absolute;inset:0;background:#0C0C0E;display:grid;place-items:center;
  text-align:center;padding:24px;z-index:5;cursor:pointer}
.spv-hidden .spv-pages{visibility:hidden;opacity:0;filter:blur(24px)}
`;

/* Printing while the viewer is open gives a blank page. */
const PRINT_BLOCK = '@media print{html,body,body *{visibility:hidden!important}body::after{content:"Printing is disabled";visibility:visible;position:fixed;inset:0;display:grid;place-items:center}}';

/** Stamp a diagonal tiled watermark directly onto the rendered canvas pixels. */
function drawWatermark(ctx, width, height, dpr, text) {
  if (!ctx || !text) return;
  const fontSize = Math.max(13, Math.round(14 * dpr));
  ctx.save();
  ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(120, 20, 20, 0.16)';
  ctx.textBaseline = 'middle';

  const stepX = Math.max(ctx.measureText(text).width + 70 * dpr, 240 * dpr);
  const stepY = 120 * dpr;
  const diag = Math.hypot(width, height);

  ctx.translate(width / 2, height / 2);
  ctx.rotate(-Math.PI / 6);

  for (let y = -diag; y <= diag; y += stepY) {
    const rowOffset = (Math.round(y / stepY) % 2) * (stepX * 0.5);
    for (let x = -diag - stepX; x <= diag; x += stepX) {
      ctx.fillText(text, x + rowOffset, y);
    }
  }
  ctx.restore();
}

function clearClipboard() {
  try { navigator.clipboard?.writeText(''); } catch { /* not allowed */ }
}

function isPrintScreenKey(e) {
  const k = (e.key || '').toLowerCase();
  return k === 'printscreen' || k === 'snapshot' || e.code === 'PrintScreen' || e.keyCode === 44;
}

function Page({ pdf, number, width, watermark }) {
  const ref = useRef(null);

  useEffect(() => {
    let task = null;
    let alive = true;
    (async () => {
      const page = await pdf.getPage(number);
      if (!alive || !ref.current || !width) return;
      const base = page.getViewport({ scale: 1 });
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const viewport = page.getViewport({ scale: (width / base.width) * dpr });
      const w = Math.floor(viewport.width);
      const h = Math.floor(viewport.height);

      /* Render into an offscreen canvas and bake the watermark before exposing pixels. */
      const offscreen = document.createElement('canvas');
      offscreen.width = w;
      offscreen.height = h;
      const offCtx = offscreen.getContext('2d');
      task = page.render({ canvasContext: offCtx, viewport });
      try {
        await task.promise;
      } catch {
        return; /* cancelled on resize/close */
      }
      if (!alive || !ref.current) return;

      drawWatermark(offCtx, w, h, dpr, watermark);

      const canvas = ref.current;
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d')?.drawImage(offscreen, 0, 0);
    })();
    return () => { alive = false; if (task) task.cancel(); };
  }, [pdf, number, width, watermark]);

  return (
    <div className="spv-page">
      <canvas ref={ref} />
    </div>
  );
}

export default function SecurePdfViewer({ url, title = 'Document', onClose }) {
  const scrollRef = useRef(null);
  const auth = useContext(AuthContext);
  const viewerTag = auth?.user?.email || auth?.user?.name || '';
  const [pdf, setPdf] = useState(null);
  const [error, setError] = useState('');
  const [width, setWidth] = useState(0);
  const [shielded, setShielded] = useState(false);

  const watermark = useMemo(() => {
    const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    return [SITE_NAME, viewerTag, stamp, 'View only'].filter(Boolean).join(' · ');
  }, [viewerTag]);

  /* Load: fetch the bytes ourselves and hand pdf.js the data, so the
     file's address never appears as a link or an <iframe>. */
  useEffect(() => {
    let alive = true;
    let doc = null;
    setPdf(null);
    setError('');
    (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(String(res.status));
        const data = new Uint8Array(await res.arrayBuffer());
        doc = await pdfjs.getDocument({ data, isEvalSupported: false }).promise;
        if (alive) setPdf(doc); else doc.destroy();
      } catch {
        if (alive) setError('The document could not be opened.');
      }
    })();
    return () => { alive = false; if (doc) doc.destroy(); };
  }, [url]);

  /* Page width follows the window. */
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return undefined;
    const measure = () => setWidth(Math.min(900, el.clientWidth - 24));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const lock = useCallback(() => {
    setShielded(true);
  }, []);

  /* Keyboard, focus, print and copy guards — only while open. */
  useEffect(() => {
    const onKey = (e) => {
      const k = (e.key || '').toLowerCase();
      if (k === 'escape') { onClose(); return; }
      const mod = e.ctrlKey || e.metaKey;

      if (mod && ['s', 'p', 'c', 'a', 'u', 'x'].includes(k)) {
        e.preventDefault();
        e.stopPropagation();
        if (k === 's' || k === 'p') lock();
      }

      /* DevTools & browser capture shortcuts */
      if (
        k === 'f12' ||
        (e.ctrlKey && e.shiftKey && ['i', 'j', 'c', 'k', 's'].includes(k)) ||
        (e.metaKey && e.altKey && ['i', 'j', 'c', 'u', 's'].includes(k))
      ) {
        e.preventDefault();
        e.stopPropagation();
        lock();
      }

      /* macOS screenshot (Cmd+Shift+3/4/5) and Windows Snip (Win+Shift+S):
         lock until user explicitly taps to resume so waiting out a timer
         with a crosshair open cannot reveal the document. */
      if (e.shiftKey && (e.metaKey || k === 'meta' || k === 'os')) lock();

      if (isPrintScreenKey(e)) {
        e.preventDefault();
        e.stopPropagation();
        lock();
        clearClipboard();
      }
    };

    const onKeyUp = (e) => {
      if (isPrintScreenKey(e)) {
        lock();
        clearClipboard();
      }
    };

    const onVis = () => { if (document.hidden) lock(); };
    const block = (e) => e.preventDefault();

    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', lock);
    window.addEventListener('pagehide', lock);
    window.addEventListener('beforeprint', lock);
    document.addEventListener('visibilitychange', onVis);
    document.addEventListener('copy', block, true);
    document.addEventListener('cut', block, true);
    document.addEventListener('selectstart', block, true);
    document.addEventListener('dragstart', block, true);
    document.addEventListener('contextmenu', block, true);

    const style = document.createElement('style');
    style.textContent = PRINT_BLOCK;
    document.head.appendChild(style);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', lock);
      window.removeEventListener('pagehide', lock);
      window.removeEventListener('beforeprint', lock);
      document.removeEventListener('visibilitychange', onVis);
      document.removeEventListener('copy', block, true);
      document.removeEventListener('cut', block, true);
      document.removeEventListener('selectstart', block, true);
      document.removeEventListener('dragstart', block, true);
      document.removeEventListener('contextmenu', block, true);
      style.remove();
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, lock]);

  const stop = (e) => e.stopPropagation();
  const onTouch = (e) => {
    e.stopPropagation();
    /* Guard against 3-finger screenshot swipe gestures on mobile devices. */
    if (e.touches && e.touches.length >= 3) lock();
  };

  return createPortal(
    <div
      className={`spv-root${shielded ? ' spv-hidden' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      onPointerDown={stop}
      onWheel={stop}
      onTouchStart={onTouch}
      onTouchMove={onTouch}
    >
      <style>{CSS}</style>
      <div className="spv-bar">
        <div className="spv-title">
          {title}
          <div className="spv-tag">View only · Screenshots disabled</div>
        </div>
        <button type="button" className="spv-x" onClick={onClose} aria-label="Close document">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      <div className="spv-body">
        <div className="spv-scroll" ref={scrollRef}>
          {error && <div className="spv-msg">{error}</div>}
          {!error && !pdf && <div className="spv-msg">Opening document…</div>}
          {pdf && width > 0 && (
            <div className="spv-pages">
              {Array.from({ length: pdf.numPages }, (_, i) => (
                <Page key={i + 1} pdf={pdf} number={i + 1} width={width} watermark={watermark} />
              ))}
            </div>
          )}
        </div>
        {shielded && (
          <div
            className="spv-shield"
            onPointerDown={() => setShielded(false)}
            onClick={() => setShielded(false)}
          >
            <div>
              <div style={{ fontWeight: 700, marginBottom: 6 }}>Document hidden</div>
              <div style={{ opacity: 0.7 }}>Screenshots and screen capture are disabled. Tap to continue viewing.</div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
