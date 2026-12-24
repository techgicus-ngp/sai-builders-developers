import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { MapCard } from '../components/Cards';
import { EmptyState, HomePartsStyles } from '../components/HomeParts';
import { SITE_NAME } from '../config/site';
import { fetchMaps } from '../services/mapsService';
import { SHARE_ROOT } from '../lib/share';
import logo from '../assets/sai-logo.png';
import '../styles/home.css';
import '../styles/home-redesign.css';

/** Public list of every available map. No login, view only. */
export default function SharedMapsPage() {
  const navigate = useNavigate();
  const [maps, setMaps] = useState([]);
  const [state, setState] = useState('loading');

  const load = useCallback(async () => {
    setState('loading');
    try {
      setMaps(await fetchMaps());
      setState('ready');
    } catch (err) {
      console.error('Error loading maps:', err);
      setState('error');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const open = (map) => navigate(
    `${SHARE_ROOT}/${encodeURIComponent(map.id)}`,
    { state: { fromList: true } },
  );

  return (
    <div className="shell sb-home" style={{ display: 'block', minHeight: '100dvh' }}>
      <HomePartsStyles />
      <main className="tabpane" style={{ maxWidth: 1160, margin: '0 auto' }}>
        <header style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <img src={logo} alt="" style={{ height: 40 }} />
          <h1 style={{
            margin: 0, fontSize: 22, color: '#5c1a1f',
            fontFamily: 'var(--app-font-display)',
          }}
          >
            {SITE_NAME}
          </h1>
        </header>

        {state === 'loading' && <div className="spinner" role="status" aria-label="Loading" />}

        {state === 'error' && (
          <EmptyState
            title="Maps didn’t load"
            body="Check your internet connection and try again."
            action={(
              <button type="button" className="linkbtn" onClick={load}>Try again</button>
            )}
          />
        )}

        {state === 'ready' && maps.length === 0 && (
          <EmptyState title="No maps yet" body="Please check again later." />
        )}

        {state === 'ready' && maps.length > 0 && (
          <div className="cardgrid">
            {maps.map((m, i) => (
              <MapCard key={m.id} map={m} index={i} onOpen={() => open(m)} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}