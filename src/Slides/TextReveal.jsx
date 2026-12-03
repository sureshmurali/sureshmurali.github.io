import { useEffect, useRef } from 'react';
import gsap from 'gsap';

export default function TextReveal({ children, inline = false, refreshToggle }) {
  const text = useRef(null);
  const mask = useRef(null);

  useEffect(() => {
    const timeline = gsap.timeline();
    timeline
      .set(text.current, { visibility: 'hidden' })
      .set(mask.current, { left: 0, width: '0%' })
      .to(mask.current, { width: '100%', duration: 0.5, ease: 'power2.inOut' })
      .set(text.current, { visibility: 'visible' })
      .to(mask.current, { left: '100%', width: '0%', duration: 0.5, ease: 'power2.inOut' });
    return () => timeline.kill();
  }, [refreshToggle]);

  return (
    <span style={{ position: 'relative', display: inline ? 'inline' : 'block' }}>
      <span ref={text} style={{ visibility: 'hidden' }}>{children}</span>
      <span
        ref={mask}
        aria-hidden="true"
        style={{ position: 'absolute', top: 0, left: 0, width: 0, height: '100%', background: 'var(--text-primary)' }}
      />
    </span>
  );
}
