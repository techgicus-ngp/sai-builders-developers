import { useLocation } from 'react-router-dom';
import { MAP_ID } from '../config/site';

/* the map id inside the link: /maps/<id>, /share/maps/<id> */
export const mapIdFromPath = (path) => {
  const m = String(path || '').match(/\/maps\/([^/?#]+)/);
  return m ? decodeURIComponent(m[1]) : null;
};

/** The map this screen is showing: taken from the link, or the configured
    MAP_ID where the route carries none. */
export function useCurrentMapId(override) {
  const { pathname } = useLocation();
  return override || mapIdFromPath(pathname) || MAP_ID || null;
}
