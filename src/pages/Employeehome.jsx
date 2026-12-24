// import React, { useCallback, useEffect, useMemo, useState } from 'react';
// import { motion } from 'framer-motion';
// import { useNavigate } from 'react-router-dom';

// import { useAuth } from '../context/Authcontext';
// import { useIsWide } from '../hooks/useMediaQuery';
// import { fetchMaps } from '../services/mapsService';
// import { watchEmployeeQuotations } from '../services/Quotationservice';
// import { userUid } from '../lib/Quote';
// import { shareMap } from '../lib/share';
// import { QuotationCard, MapCard } from '../components/Cards';
// import {
//   Avatar, CameraIcon, DocIcon, EmptyState, FilterChip, HomePartsStyles,
//   MapIcon, NavRail, SearchBar, ShareIcon, SignOutIcon,
// } from '../components/HomeParts';
// import saiLogoClear from '../assets/sai-logo.png';
// import bannerLg from '../assets/banner-hero.webp';
// import bannerSm from '../assets/banner-hero-sm.webp';
// import '../styles/home.css';
// import '../styles/home-redesign.css';

// /* Lazy, so SiteVisitTab stays out of the main bundle until selected. */
// const SiteVisitTab = React.lazy(() => import('./SiteVisitTab'));

// const TABS = [
//   { key: 'maps', label: 'Layout maps', icon: <MapIcon /> },
//   { key: 'quotations', label: 'Quotations', icon: <DocIcon /> },
//   { key: 'visits', label: 'Site visit', icon: <CameraIcon /> },
// ];

// function ShareStyles() {
//   return (
//     <style>{`
//       .cardwrap { position: relative; }
//       .sharebtn {
//         position: absolute; top: 10px; right: 10px; z-index: 2;
//         display: grid; place-items: center;
//         width: 34px; height: 34px;
//         border: 1px solid rgba(90, 62, 27, 0.16);
//         border-radius: 10px;
//         background: rgba(255, 255, 255, 0.94);
//         color: #5c1a1f;
//         box-shadow: 0 6px 14px -8px rgba(90, 62, 27, 0.45);
//         cursor: pointer; opacity: 0.92;
//         transition: opacity 120ms linear, background 150ms ease, color 150ms ease;
//       }
//       .sharebtn:hover { opacity: 1; background: #5c1a1f; color: #ffffff; }
//       .hp-action-row {
//         display: flex;
//         align-items: center;
//         gap: 10px;
//         flex-wrap: wrap;
//       }
//       .hp-primary-btn {
//         display: inline-flex;
//         align-items: center;
//         gap: 8px;
//         min-height: 44px;
//         padding: 0 18px;
//         border: none;
//         border-radius: 12px;
//         background: #5c1a1f;
//         color: #ffffff;
//         font: 600 13.5px/1 inherit;
//         letter-spacing: 0.01em;
//         cursor: pointer;
//         white-space: nowrap;
//         box-shadow: 0 10px 20px -14px rgba(92, 26, 31, 0.9);
//         transition: background 150ms ease, transform 150ms ease;
//       }
//       .hp-primary-btn:hover { background: #b0472a; transform: translateY(-1px); }
//       @media (hover: none) { .sharebtn { opacity: 1; } }
//       @media (prefers-reduced-motion: reduce) {
//         .sharebtn, .hp-primary-btn { transition: none; }
//       }
//     `}</style>
//   );
// }

// function Hero() {
//   return (
//     <div className="sb-hero">
//       <img
//         src={bannerLg}
//         srcSet={`${bannerSm} 960w, ${bannerLg} 1920w`}
//         sizes="(min-width: 900px) 80vw, 100vw"
//         width="1920"
//         height="1080"
//         alt="Sai Builders & Developers"
//         fetchpriority="high"
//       />
//     </div>
//   );
// }

// function Spinner() {
//   return <div className="spinner" role="status" aria-label="Loading" />;
// }

// export default function EmployeeHome() {
//   const { user, signOut } = useAuth();
//   const navigate = useNavigate();
//   const isWide = useIsWide();

//   const [tab, setTab] = useState(0);
//   const uid = userUid(user);
//   const isAdmin = user?.role === 'admin';
//   const canCreateQuote = user?.role !== 'guest';

//   // ── Quotations (live) ────────────────────────────────────────────────
//   const [quotations, setQuotations] = useState([]);
//   const [quotesLoading, setQuotesLoading] = useState(true);
//   const [quotesError, setQuotesError] = useState(null);
//   const [quoteSearch, setQuoteSearch] = useState('');

//   useEffect(() => {
//     if (!uid) return undefined;
//     setQuotesLoading(true);
//     return watchEmployeeQuotations(
//       uid,
//       (list) => {
//         setQuotations(list);
//         setQuotesLoading(false);
//         setQuotesError(null);
//       },
//       (err) => {
//         console.error('[quotations]', err);
//         setQuotesError(
//           err?.code === 'failed-precondition'
//             ? 'This list needs a Firestore index that does not exist yet. The browser console has a link that creates it.'
//             : err?.message || 'Could not load quotations.',
//         );
//         setQuotesLoading(false);
//       },
//       { isAdmin },
//     );
//   }, [uid, isAdmin]);

//   // ── Maps ─────────────────────────────────────────────────────────────
//   const [maps, setMaps] = useState([]);
//   const [mapsLoading, setMapsLoading] = useState(true);
//   const [mapSearch, setMapSearch] = useState('');
//   const [mapFilter, setMapFilter] = useState('All');

//   const loadMaps = useCallback(async () => {
//     setMapsLoading(true);
//     try {
//       setMaps(await fetchMaps());
//     } catch (err) {
//       console.error('Error loading maps:', err);
//     } finally {
//       setMapsLoading(false);
//     }
//   }, []);

//   useEffect(() => { loadMaps(); }, [loadMaps]);

//   // ── Derived lists ────────────────────────────────────────────────────
//   const filteredQuotes = useMemo(() => {
//     const q = quoteSearch.trim().toLowerCase();
//     if (!q) return quotations;
//     return quotations.filter((x) => (
//       x.customerName.toLowerCase().includes(q)
//       || x.plotNumber.toLowerCase().includes(q)
//       || x.projectName.toLowerCase().includes(q)
//       || x.mobileNumber.toLowerCase().includes(q)
//     ));
//   }, [quotations, quoteSearch]);

//   const filteredMaps = useMemo(() => {
//     const q = mapSearch.trim().toLowerCase();
//     let list = q
//       ? maps.filter((m) => (m.name || m.id || '').toLowerCase().includes(q))
//       : [...maps];
//     if (mapFilter === 'Recent') {
//       const timeOf = (m) => {
//         const d = m.createdDate?.toDate ? m.createdDate.toDate() : new Date(m.createdDate || 0);
//         return Number.isNaN(d.getTime()) ? 0 : d.getTime();
//       };
//       list.sort((a, b) => timeOf(b) - timeOf(a));
//     }
//     return list;
//   }, [maps, mapSearch, mapFilter]);

//   const openMap = (map) => navigate(`/maps/${encodeURIComponent(map.id)}`);
//   const openQuotation = (q) => navigate(`/quotations/${q.id}`);

//   const onShare = (e, map) => {
//     e.stopPropagation();
//     e.preventDefault();
//     shareMap(map);
//   };

//   const railTabs = useMemo(() => TABS.map((t) => (
//     t.key === 'quotations' ? { ...t, count: quotations.length } : t
//   )), [quotations.length]);

//   // ── Tab bodies ───────────────────────────────────────────────────────
//   const mapsTab = (
//     <div className="tabpane">
//       <div className="tabpane-controls">
//         <SearchBar
//           value={mapSearch}
//           onChange={setMapSearch}
//           placeholder="Search maps"
//         />
//         <div className="chiprow">
//           {['All', 'Recent'].map((f) => (
//             <FilterChip
//               key={f}
//               label={f}
//               value={f}
//               selected={mapFilter}
//               onSelect={setMapFilter}
//             />
//           ))}
//         </div>
//         <div className="tabpane-meta">
//           <span>{filteredMaps.length} map{filteredMaps.length === 1 ? '' : 's'}</span>
//           <button type="button" className="linkbtn" onClick={loadMaps}>Refresh</button>
//         </div>
//       </div>

//       {mapsLoading ? <Spinner /> : filteredMaps.length === 0 ? (
//         <EmptyState
//           searching={!!mapSearch}
//           title={mapSearch ? 'No maps match that search' : 'No maps yet'}
//           body={mapSearch
//             ? 'Try a shorter or different term.'
//             : 'Maps appear here once an admin publishes them.'}
//         />
//       ) : (
//         <div className="cardgrid">
//           {filteredMaps.map((m, i) => (
//             <div className="cardwrap" key={m.id}>
//               <MapCard map={m} index={i} onOpen={() => openMap(m)} />
//               <button
//                 type="button"
//                 className="sharebtn"
//                 title="Share map link"
//                 aria-label={`Share ${m.name || 'map'}`}
//                 onClick={(e) => onShare(e, m)}
//               >
//                 <ShareIcon />
//               </button>
//             </div>
//           ))}
//         </div>
//       )}
//     </div>
//   );

//   const quotationsTab = (
//     <div className="tabpane">
//       <div className="tabpane-controls">
//         <div className="hp-action-row">
//           <div style={{ flex: 1, minWidth: 220 }}>
//             <SearchBar
//               value={quoteSearch}
//               onChange={setQuoteSearch}
//               placeholder="Search by customer, project, mobile or plot"
//             />
//           </div>
//           {canCreateQuote && (
//             <button
//               type="button"
//               className="hp-primary-btn"
//               onClick={() => navigate('/quotations/new')}
//             >
//               + New quotation
//             </button>
//           )}
//         </div>
//         <div className="tabpane-meta">
//           <span>{filteredQuotes.length} quotation{filteredQuotes.length === 1 ? '' : 's'}</span>
//           <button type="button" className="linkbtn" onClick={() => navigate('/quotations')}>
//             Open full list
//           </button>
//         </div>
//       </div>

//       {quotesError ? (
//         <EmptyState
//           title="Quotations didn’t load"
//           body={quotesError}
//         />
//       ) : quotesLoading ? <Spinner /> : filteredQuotes.length === 0 ? (
//         <EmptyState
//           searching={!!quoteSearch}
//           title={quoteSearch ? 'No quotations match that search' : 'No quotations yet'}
//           body={quoteSearch
//             ? 'Try a shorter or different term.'
//             : 'Create one with + New quotation or from any plot in a layout map.'}
//         />
//       ) : (
//         <div className="cardgrid">
//           {filteredQuotes.map((q, i) => (
//             <QuotationCard
//               key={q.id}
//               quotation={q}
//               index={i}
//               onOpen={() => openQuotation(q)}
//             />
//           ))}
//         </div>
//       )}
//     </div>
//   );

//   const PANES = {
//     maps: mapsTab,
//     quotations: quotationsTab,
//     visits: (
//       <React.Suspense fallback={<Spinner />}>
//         <SiteVisitTab user={user} maps={maps} />
//       </React.Suspense>
//     ),
//   };

//   const pane = PANES[TABS[tab]?.key] || mapsTab;
//   const theme = {
//     '--hp-accent': '#5c1a1f',
//     '--hp-panel': '#ffffff',
//     '--hp-hair': 'rgba(90, 62, 27, 0.14)',
//   };

//   // ── Shells ───────────────────────────────────────────────────────────
//   if (isWide) {
//     return (
//       <>
//         <HomePartsStyles />
//         <ShareStyles />
//         <div className="shell shell--wide sb-home" style={theme}>
//           <NavRail
//             tabs={railTabs}
//             active={tab}
//             onSelect={setTab}
//             userName={user?.name || ''}
//             userRole={user?.role}
//             onSignOut={signOut}
//           />
//           <main className="shell-main">
//             {tab === 0 && <Hero />}
//             <div className="shell-content">{pane}</div>
//           </main>
//         </div>
//       </>
//     );
//   }

//   return (
//     <>
//       <HomePartsStyles />
//       <ShareStyles />
//       <div className="shell sb-home" style={theme}>
//         <motion.header
//           className="phone-head"
//           initial={{ opacity: 0, y: -18 }}
//           animate={{ opacity: 1, y: 0 }}
//           transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
//         >
//           <div className="phone-head-top">
//             <Avatar name={user?.name || ''} />
//             <div className="phone-head-who">
//               <span>Welcome back,</span>
//               <strong>{user?.name}</strong>
//             </div>
//             <img
//               className="phone-head-logo"
//               src={saiLogoClear}
//               alt="Sai Builders"
//               onError={(e) => { e.currentTarget.style.display = 'none'; }}
//             />
//             <button
//               type="button"
//               className="iconbtn"
//               onClick={signOut}
//               aria-label="Sign out"
//             >
//               <SignOutIcon />
//             </button>
//           </div>

//           <div className="segmented" role="tablist">
//             {TABS.map((t, i) => (
//               <button
//                 key={t.key}
//                 type="button"
//                 role="tab"
//                 aria-selected={tab === i}
//                 className={`segmented-tab${tab === i ? ' is-on' : ''}`}
//                 onClick={() => setTab(i)}
//               >
//                 <span className="segmented-icon" aria-hidden="true">{t.icon}</span>
//                 {t.label}
//               </button>
//             ))}
//           </div>
//         </motion.header>

//         {tab === 0 && <Hero />}
//         <main className="shell-content">{pane}</main>
//       </div>
//     </>
//   );
// }






//multiple maps can be shared 


import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../context/Authcontext';
import { SITE_NAME } from '../config/site';
import { useIsWide } from '../hooks/useMediaQuery';
import { fetchMaps } from '../services/mapsService';
import { watchEmployeeQuotations } from '../services/Quotationservice';
import { userUid } from '../lib/Quote';
import { shareAllMaps, shareMap } from '../lib/share';
import { QuotationCard, MapCard } from '../components/Cards';
import {
  Avatar, CameraIcon, DocIcon, EmptyState, FilterChip, HomePartsStyles,
  MapIcon, NavRail, SearchBar, ShareIcon, SignOutIcon,
} from '../components/HomeParts';
import saiLogoClear from '../assets/sai-logo.png';
import bannerLg from '../assets/banner-hero.webp';
import bannerSm from '../assets/banner-hero-sm.webp';
import '../styles/home.css';
import '../styles/home-redesign.css';

/* Lazy, so SiteVisitTab stays out of the main bundle until selected. */
const SiteVisitTab = React.lazy(() => import('./SiteVisitTab'));

const TABS = [
  { key: 'maps', label: 'Layout maps', icon: <MapIcon /> },
  { key: 'quotations', label: 'Quotations', icon: <DocIcon /> },
  { key: 'visits', label: 'Site visit', icon: <CameraIcon /> },
];

function ShareStyles() {
  return (
    <style>{`
      .cardwrap { position: relative; }
      .sharebtn {
        position: absolute; top: 10px; right: 10px; z-index: 2;
        display: grid; place-items: center;
        width: 34px; height: 34px;
        border: 1px solid rgba(90, 62, 27, 0.16);
        border-radius: 10px;
        background: rgba(255, 255, 255, 0.94);
        color: #5c1a1f;
        box-shadow: 0 6px 14px -8px rgba(90, 62, 27, 0.45);
        cursor: pointer; opacity: 0.92;
        transition: opacity 120ms linear, background 150ms ease, color 150ms ease;
      }
      .sharebtn:hover { opacity: 1; background: #5c1a1f; color: #ffffff; }
      .hp-action-row {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .hp-primary-btn {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-height: 44px;
        padding: 0 18px;
        border: none;
        border-radius: 12px;
        background: #5c1a1f;
        color: #ffffff;
        font: 600 13.5px/1 inherit;
        letter-spacing: 0.01em;
        cursor: pointer;
        white-space: nowrap;
        box-shadow: 0 10px 20px -14px rgba(92, 26, 31, 0.9);
        transition: background 150ms ease, transform 150ms ease;
      }
      .hp-primary-btn:hover { background: #b0472a; transform: translateY(-1px); }
      @media (hover: none) { .sharebtn { opacity: 1; } }
      @media (prefers-reduced-motion: reduce) {
        .sharebtn, .hp-primary-btn { transition: none; }
      }
    `}</style>
  );
}

function Hero() {
  return (
    <div className="sb-hero">
      <img
        src={bannerLg}
        srcSet={`${bannerSm} 960w, ${bannerLg} 1920w`}
        sizes="(min-width: 900px) 80vw, 100vw"
        width="1920"
        height="1080"
        alt="Sai Builders & Developers"
        fetchpriority="high"
      />
    </div>
  );
}

function Spinner() {
  return <div className="spinner" role="status" aria-label="Loading" />;
}

export default function EmployeeHome() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const isWide = useIsWide();

  const [tab, setTab] = useState(0);
  const uid = userUid(user);
  const isAdmin = user?.role === 'admin';
  const canCreateQuote = user?.role !== 'guest';

  // ── Quotations (live) ────────────────────────────────────────────────
  const [quotations, setQuotations] = useState([]);
  const [quotesLoading, setQuotesLoading] = useState(true);
  const [quotesError, setQuotesError] = useState(null);
  const [quoteSearch, setQuoteSearch] = useState('');

  useEffect(() => {
    if (!uid) return undefined;
    setQuotesLoading(true);
    return watchEmployeeQuotations(
      uid,
      (list) => {
        setQuotations(list);
        setQuotesLoading(false);
        setQuotesError(null);
      },
      (err) => {
        console.error('[quotations]', err);
        setQuotesError(
          err?.code === 'failed-precondition'
            ? 'This list needs a Firestore index that does not exist yet. The browser console has a link that creates it.'
            : err?.message || 'Could not load quotations.',
        );
        setQuotesLoading(false);
      },
      { isAdmin },
    );
  }, [uid, isAdmin]);

  // ── Maps ─────────────────────────────────────────────────────────────
  const [maps, setMaps] = useState([]);
  const [mapsLoading, setMapsLoading] = useState(true);
  const [mapSearch, setMapSearch] = useState('');
  const [mapFilter, setMapFilter] = useState('All');

  const loadMaps = useCallback(async () => {
    setMapsLoading(true);
    try {
      setMaps(await fetchMaps());
    } catch (err) {
      console.error('Error loading maps:', err);
    } finally {
      setMapsLoading(false);
    }
  }, []);

  useEffect(() => { loadMaps(); }, [loadMaps]);

  // ── Derived lists ────────────────────────────────────────────────────
  const filteredQuotes = useMemo(() => {
    const q = quoteSearch.trim().toLowerCase();
    if (!q) return quotations;
    return quotations.filter((x) => (
      x.customerName.toLowerCase().includes(q)
      || x.plotNumber.toLowerCase().includes(q)
      || x.projectName.toLowerCase().includes(q)
      || x.mobileNumber.toLowerCase().includes(q)
    ));
  }, [quotations, quoteSearch]);

  const filteredMaps = useMemo(() => {
    const q = mapSearch.trim().toLowerCase();
    let list = q
      ? maps.filter((m) => (m.name || m.id || '').toLowerCase().includes(q))
      : [...maps];
    if (mapFilter === 'Recent') {
      const timeOf = (m) => {
        const d = m.createdDate?.toDate ? m.createdDate.toDate() : new Date(m.createdDate || 0);
        return Number.isNaN(d.getTime()) ? 0 : d.getTime();
      };
      list.sort((a, b) => timeOf(b) - timeOf(a));
    }
    return list;
  }, [maps, mapSearch, mapFilter]);

  const openMap = (map) => navigate(`/maps/${encodeURIComponent(map.id)}`);
  const openQuotation = (q) => navigate(`/quotations/${q.id}`);

  const onShare = (e, map) => {
    e.stopPropagation();
    e.preventDefault();
    shareMap(map);
  };

  const railTabs = useMemo(() => TABS.map((t) => (
    t.key === 'quotations' ? { ...t, count: quotations.length } : t
  )), [quotations.length]);

  // ── Tab bodies ───────────────────────────────────────────────────────
  const mapsTab = (
    <div className="tabpane">
      <div className="tabpane-controls">
        <div className="hp-action-row">
          <div style={{ flex: 1, minWidth: 220 }}>
            <SearchBar
              value={mapSearch}
              onChange={setMapSearch}
              placeholder="Search maps"
            />
          </div>
          <button
            type="button"
            className="hp-primary-btn"
            onClick={() => shareAllMaps(SITE_NAME)}
          >
            <ShareIcon />
            Share all maps
          </button>
        </div>
        <div className="chiprow">
          {['All', 'Recent'].map((f) => (
            <FilterChip
              key={f}
              label={f}
              value={f}
              selected={mapFilter}
              onSelect={setMapFilter}
            />
          ))}
        </div>
        <div className="tabpane-meta">
          <span>{filteredMaps.length} map{filteredMaps.length === 1 ? '' : 's'}</span>
          <button type="button" className="linkbtn" onClick={loadMaps}>Refresh</button>
        </div>
      </div>

      {mapsLoading ? <Spinner /> : filteredMaps.length === 0 ? (
        <EmptyState
          searching={!!mapSearch}
          title={mapSearch ? 'No maps match that search' : 'No maps yet'}
          body={mapSearch
            ? 'Try a shorter or different term.'
            : 'Maps appear here once an admin publishes them.'}
        />
      ) : (
        <div className="cardgrid">
          {filteredMaps.map((m, i) => (
            <div className="cardwrap" key={m.id}>
              <MapCard map={m} index={i} onOpen={() => openMap(m)} />
              <button
                type="button"
                className="sharebtn"
                title="Share map link"
                aria-label={`Share ${m.name || 'map'}`}
                onClick={(e) => onShare(e, m)}
              >
                <ShareIcon />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const quotationsTab = (
    <div className="tabpane">
      <div className="tabpane-controls">
        <div className="hp-action-row">
          <div style={{ flex: 1, minWidth: 220 }}>
            <SearchBar
              value={quoteSearch}
              onChange={setQuoteSearch}
              placeholder="Search by customer, project, mobile or plot"
            />
          </div>
          {canCreateQuote && (
            <button
              type="button"
              className="hp-primary-btn"
              onClick={() => navigate('/quotations/new')}
            >
              + New quotation
            </button>
          )}
        </div>
        <div className="tabpane-meta">
          <span>{filteredQuotes.length} quotation{filteredQuotes.length === 1 ? '' : 's'}</span>
          <button type="button" className="linkbtn" onClick={() => navigate('/quotations')}>
            Open full list
          </button>
        </div>
      </div>

      {quotesError ? (
        <EmptyState
          title="Quotations didn’t load"
          body={quotesError}
        />
      ) : quotesLoading ? <Spinner /> : filteredQuotes.length === 0 ? (
        <EmptyState
          searching={!!quoteSearch}
          title={quoteSearch ? 'No quotations match that search' : 'No quotations yet'}
          body={quoteSearch
            ? 'Try a shorter or different term.'
            : 'Create one with + New quotation or from any plot in a layout map.'}
        />
      ) : (
        <div className="cardgrid">
          {filteredQuotes.map((q, i) => (
            <QuotationCard
              key={q.id}
              quotation={q}
              index={i}
              onOpen={() => openQuotation(q)}
            />
          ))}
        </div>
      )}
    </div>
  );

  const PANES = {
    maps: mapsTab,
    quotations: quotationsTab,
    visits: (
      <React.Suspense fallback={<Spinner />}>
        <SiteVisitTab user={user} maps={maps} />
      </React.Suspense>
    ),
  };

  const pane = PANES[TABS[tab]?.key] || mapsTab;
  const theme = {
    '--hp-accent': '#5c1a1f',
    '--hp-panel': '#ffffff',
    '--hp-hair': 'rgba(90, 62, 27, 0.14)',
  };

  // ── Shells ───────────────────────────────────────────────────────────
  if (isWide) {
    return (
      <>
        <HomePartsStyles />
        <ShareStyles />
        <div className="shell shell--wide sb-home" style={theme}>
          <NavRail
            tabs={railTabs}
            active={tab}
            onSelect={setTab}
            userName={user?.name || ''}
            userRole={user?.role}
            onSignOut={signOut}
          />
          <main className="shell-main">
            {tab === 0 && <Hero />}
            <div className="shell-content">{pane}</div>
          </main>
        </div>
      </>
    );
  }

  return (
    <>
      <HomePartsStyles />
      <ShareStyles />
      <div className="shell sb-home" style={theme}>
        <motion.header
          className="phone-head"
          initial={{ opacity: 0, y: -18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="phone-head-top">
            <Avatar name={user?.name || ''} />
            <div className="phone-head-who">
              <span>Welcome back,</span>
              <strong>{user?.name}</strong>
            </div>
            <img
              className="phone-head-logo"
              src={saiLogoClear}
              alt="Sai Builders"
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
            <button
              type="button"
              className="iconbtn"
              onClick={signOut}
              aria-label="Sign out"
            >
              <SignOutIcon />
            </button>
          </div>

          <div className="segmented" role="tablist">
            {TABS.map((t, i) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === i}
                className={`segmented-tab${tab === i ? ' is-on' : ''}`}
                onClick={() => setTab(i)}
              >
                <span className="segmented-icon" aria-hidden="true">{t.icon}</span>
                {t.label}
              </button>
            ))}
          </div>
        </motion.header>

        {tab === 0 && <Hero />}
        <main className="shell-content">{pane}</main>
      </div>
    </>
  );
}