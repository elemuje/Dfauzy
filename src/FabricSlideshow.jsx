import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';

const featuredIds = [
  'wa-5329561690490766', // Royal Swiss
  'wa-5860653843984385', // Cord Lace
  'wa-8698344406935059', // Medium Ankara
  'wa-8899276780158206', // Swiss Voile
];

export default function FabricSlideshow({ fabrics }) {
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hovered, setHovered] = useState(false);
  const slides = featuredIds.map((id) => fabrics.find((fabric) => fabric.id === id)).filter((fabric) => fabric?.image);
  const count = slides.length;
  const active = position % Math.max(1, count);

  useEffect(() => {
    if (!playing || hovered || count < 2) return;
    const timer = window.setInterval(() => setPosition((index) => (index + 1) % count), 6500);
    return () => window.clearInterval(timer);
  }, [count, hovered, playing]);

  function move(step) {
    setPlaying(false);
    setPosition((index) => (index + count + step) % count);
  }

  if (!count) {
    return <div className="intro-slideshow intro-slideshow-fallback" aria-hidden="true" />;
  }

  return (
    <div className="intro-slideshow" role="group" aria-label="Featured fabrics" aria-roledescription="slideshow"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocusCapture={(event) => {
        if (event.target.matches(':focus-visible') && !event.currentTarget.contains(event.relatedTarget)) setPlaying(false);
      }}>
      <div className="intro-slides" aria-live={playing ? 'off' : 'polite'}>
        {slides.map((fabric, index) => (
          <figure className={'intro-slide' + (index === active ? ' is-active' : '')}
            aria-hidden={index !== active} key={fabric.id}>
            <img src={fabric.image} alt="" decoding="async" fetchPriority={index === 0 ? 'high' : 'low'} />
            <figcaption>{fabric.name}</figcaption>
          </figure>
        ))}
      </div>
      {count > 1 && <div className="intro-slide-controls">
        <button type="button" aria-label="Previous fabric" onClick={() => move(-1)}><ChevronLeft size={19} /></button>
        <button type="button" aria-label={playing ? 'Pause slideshow' : 'Play slideshow'} onClick={() => setPlaying((value) => !value)}>
          {playing ? <Pause size={15} /> : <Play size={15} />}
        </button>
        <button type="button" aria-label="Next fabric" onClick={() => move(1)}><ChevronRight size={19} /></button>
      </div>}
    </div>
  );
}
