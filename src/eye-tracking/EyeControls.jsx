import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { startEyeTracking } from './trackEyes';
import './controls.css';

function positionMarker(element, eye) {
  element.style.left = `${eye.x * 100}%`;
  element.style.top = `${eye.y * 100}%`;
  const symbol = eye.closed ? '-' : '+';
  if (element.textContent !== symbol) element.textContent = symbol;
}

export default function EyeControls() {
  const [theme, setTheme] = useState('dark');
  const [enabled, setEnabled] = useState(false);
  const [message, setMessage] = useState('');
  const overlay = useRef(null);
  const leftMarker = useRef(null);
  const rightMarker = useRef(null);
  const toggleTheme = useCallback(() => setTheme(current => current === 'dark' ? 'light' : 'dark'), []);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (!enabled) return;
    const layer = overlay.current;
    let hasFace = false;
    const stop = startEyeTracking({
      onReady: () => setMessage('Look toward the camera.'),
      onEyes: eyes => {
        if (Boolean(eyes) !== hasFace) {
          hasFace = Boolean(eyes);
          layer.hidden = !hasFace;
          setMessage(hasFace ? 'Blink to switch themes.' : 'Look toward the camera.');
        }
        if (!eyes) return;
        positionMarker(leftMarker.current, eyes.left);
        positionMarker(rightMarker.current, eyes.right);
        if (eyes.blink) toggleTheme();
      },
      onError: reason => {
        setMessage(reason);
        setEnabled(false);
      },
    });

    function stopForNavigation() {
      stop();
      setEnabled(false);
      setMessage('');
    }
    window.addEventListener('pagehide', stopForNavigation);
    return () => {
      stop();
      layer.hidden = true;
      window.removeEventListener('pagehide', stopForNavigation);
    };
  }, [enabled, toggleTheme]);

  function toggleTracking() {
    if (!enabled && !window.isSecureContext) {
      setMessage('Open this page over HTTPS or on localhost to use the camera.');
      return;
    }
    if (!enabled && !navigator.mediaDevices?.getUserMedia) {
      setMessage('This browser does not support camera access.');
      return;
    }
    setMessage(enabled ? '' : 'Starting eye tracking…');
    setEnabled(!enabled);
  }

  const nextTheme = theme === 'dark' ? 'light' : 'dark';
  return (
    <>
      <div className="eye-markers" ref={overlay} aria-hidden="true" hidden>
        <span ref={leftMarker} /><span ref={rightMarker} />
      </div>
      <div className="eye-controls">
        <div className="eye-controls__buttons">
          <button type="button" onClick={toggleTracking} aria-describedby="eye-tracking-status">
            {enabled ? 'Stop eye tracking' : 'Enable eye tracking'}
          </button>
          <button type="button" onClick={toggleTheme} aria-label={`Switch to ${nextTheme} mode`}>
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
        </div>
        <span id="eye-tracking-status" role="status">{message}</span>
      </div>
    </>
  );
}
