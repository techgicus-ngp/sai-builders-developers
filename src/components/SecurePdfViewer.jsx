import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

/* ═══════════════════════════════════════════════════════════════
   View-only PDF viewer.

   The PDF is never handed to the browser's own viewer (which has
   Download / Print / Save buttons). Each page is drawn into a <canvas>
   inside the app, with no text layer, so there is nothing to save,
   select or copy. On top of that:

     - right-click, drag, text selection are off
     - Ctrl/Cmd + S, P, C, A, U are blocked while it is open
     - printing the page prints a blank sheet
     - the pages blank out when the tab loses focus or is hidden
       (snipping tools, app switcher, screen-recorder overlays), and
       when PrintScreen or the Mac screenshot shortcut is pressed
     - a watermark is tiled over every page, so any photo or capture
       that still gets through carries the site name and date

   A web page cannot stop the phone's own screenshot buttons or a
   camera pointed at the screen — the watermark is the answer to those.
   ═══════════════════════════════════════════════════════════════ */

const WATERMARK = `${import.meta.env.VITE_SITE_NAME || 'Sai Builders & Developers'} · View only`;
const MAX_DPR = 2;

const CSS = `
.spv-root{position:fixed;inset:0;z-index:10000;display:flex;flex-direction:column;
  background:rgba(12,12,14,.96);color:#EEE;font:500 14px/1.3 system-ui,sans-serif;
  -webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.spv-bar{display:flex;align-items:center;gap:12px;padding:10px 14px;
  padding-top:max(10px,env(safe-area-inset-top));border-bottom:1px solid rgba(255,255,255,.12)}
.spv-title{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700}
.spv-tag{font-size:11px;letter-spacing:.06em;text-transform:uppercase;opacity:.6}
.spv-x{width:40px;height:40px;border-radius:10px;border:1px solid rgba(255,255,255,.18);
  background:transparent;color:inherit;display:grid;place-items:center;cursor:pointer}
.spv-x:hover{background:rgba(255,255,255,.08)}
.spv-scroll{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:16px 12px 40px}
.spv-pages{max-width:900px;margin:0 auto;display:grid;gap:14px}
.spv-page{position:relative;background:#fff;box-shadow:0 6px 24px rgba(0,0,0,.5);overflow:hidden}
.spv-page canvas{display:block;width:100%;height:auto;pointer-events:none}
.spv-wm{position:absolute;inset:-50%;pointer-events:none;transform:rotate(-30deg);
  display:flex;flex-wrap:wrap;align-content:flex-start;gap:70px 90px;
  color:rgba(120,20,20,.16);font:700 20px/1 system-ui,sans-serif;white-space:nowrap}
.spv-msg{padding:60px 20px;text-align:center;opacity:.75}
.spv-shield{position:absolute;inset:0;background:#0C0C0E;display:grid;place-items:center;
  text-align:center;padding:24px;z-index:2}
.spv-hidden .spv-pages{visibility:hidden}
`;

/* Printing while the viewer is open gives a blank page. */
const PRINT_BLOCK = '@media print{body *{visibility:hidden!important}body::after{content:"Printing is disabled";visibility:visible}}';

function Watermark() {
  const items = Array.from({ length: 60 }, (_, i) => <span key={i}>{WATERMARK}</span>);
  return <div className="spv-wm" aria-hidden="true">{items}</div>;
}

function Page({ pdf, number, width }) {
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
      const canvas = ref.current;
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      task = page.render({ canvasContext: canvas.getContext('2d'), viewport });
      try { await task.promise; } catch { /* cancelled on resize/close */ }
    })();
    return () => { alive = false; if (task) task.cancel(); };
  }, [pdf, number, width]);

  return (
    <div className="spv-page">
      <canvas ref={ref} />
      <Watermark />
    </div>
  );
}

export default function SecurePdfViewer({ url, title = 'Document', onClose }) {
  const scrollRef = useRef(null);
  const [pdf, setPdf] = useState(null);
  const [error, setError] = useState('');
  const [width, setWidth] = useState(0);
  const [shielded, setShielded] = useState(false);
  const timerRef = useRef(0);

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

  const flash = useCallback((ms = 1500) => {
    setShielded(true);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setShielded(false), ms);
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
      }
      /* macOS screenshot (Cmd+Shift+3/4/5) and Windows Snip (Win+Shift+S):
         the modifier pair arrives before the capture does. */
      if (e.shiftKey && (e.metaKey || k === 'meta' || k === 'os')) flash(2500);
      if (k === 'printscreen') flash(2500);
    };
    const onKeyUp = (e) => {
      if ((e.key || '').toLowerCase() === 'printscreen') {
        flash(2500);
        /* Windows puts the capture on the clipboard: overwrite it. */
        try { navigator.clipboard?.writeText(''); } catch { /* not allowed */ }
      }
    };
    const hide = () => setShielded(true);
    const onVis = () => { if (document.hidden) setShielded(true); };
    const block = (e) => e.preventDefault();

    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', hide);
    document.addEventListener('visibilitychange', onVis);
    document.addEventListener('copy', block, true);
    window.addEventListener('beforeprint', hide);

    const style = document.createElement('style');
    style.textContent = PRINT_BLOCK;
    document.head.appendChild(style);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      clearTimeout(timerRef.current);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', hide);
      document.removeEventListener('visibilitychange', onVis);
      document.removeEventListener('copy', block, true);
      window.removeEventListener('beforeprint', hide);
      style.remove();
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, flash]);

  const stop = (e) => e.stopPropagation();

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
      onTouchStart={stop}
    >
      <style>{CSS}</style>
      <div className="spv-bar">
        <div className="spv-title">
          {title}
          <div className="spv-tag">View only</div>
        </div>
        <button type="button" className="spv-x" onClick={onClose} aria-label="Close document">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      <div className="spv-scroll" ref={scrollRef} style={{ position: 'relative' }}>
        {error && <div className="spv-msg">{error}</div>}
        {!error && !pdf && <div className="spv-msg">Opening document…</div>}
        {pdf && width > 0 && (
          <div className="spv-pages">
            {Array.from({ length: pdf.numPages }, (_, i) => (
              <Page key={i + 1} pdf={pdf} number={i + 1} width={width} />
            ))}
          </div>
        )}
        {shielded && (
          <div
            className="spv-shield"
            onPointerDown={() => setShielded(false)}
            onClick={() => setShielded(false)}
          >
            <div>
              <div style={{ fontWeight: 700, marginBottom: 6 }}>Document hidden</div>
              <div style={{ opacity: 0.7 }}>Tap to continue viewing</div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
