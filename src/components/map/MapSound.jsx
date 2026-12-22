import { useEffect } from 'react';
import anandvan from '../../assets/aanandvan.mp3';
import anandvanVihar from '../../assets/aanandvan-vihar.mp3';

/* One sound per map id. A map with no entry stays silent. */
const SOUNDS = {
  jpq982Jm0Ra98OBhBCTd: anandvan,
  dtGHSuIBRVEUpnJDoow4: anandvanVihar,
};

/* what a browser counts as the person having touched the page */
const GESTURES = ['pointerup', 'touchend', 'click', 'keydown'];

/**
 * Plays the map's sound once, when the map has finished loading.
 * Browsers often refuse sound until the person has touched the page (a
 * link opened from WhatsApp, a refresh). In that case it plays on the
 * first tap or key press instead.
 */
export default function MapSound({ maps, map, mapId }) {
  useEffect(() => {
    const url = SOUNDS[mapId];
    if (!maps || !map || !url) return undefined;

    const audio = new Audio(url);
    audio.preload = 'auto';
    let alive = true;

    const stopWaiting = () => GESTURES.forEach((g) => document.removeEventListener(g, play, true));
    function play() {
      stopWaiting();
      const p = audio.play();
      if (p) {
        p.catch(() => {
          if (alive) GESTURES.forEach((g) => document.addEventListener(g, play, true));
        });
      }
    }

    const listener = maps.event.addListenerOnce(map, 'tilesloaded', play);

    return () => {
      alive = false;
      maps.event.removeListener(listener);
      stopWaiting();
      audio.pause();
    };
  }, [maps, map, mapId]);

  return null;
}
