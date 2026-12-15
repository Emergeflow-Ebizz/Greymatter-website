import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { TEMPLATE_KEYS, sampleSlides } from '../lib/carouselTemplates';
import { SPECIALIZATIONS } from '../lib/format';
import TemplateSlide from './templates/TemplateSlide';
import '../styles/landing.css';

// Lucide line icons (24px grid), drawn at 1.5px.
const PATHS = {
  calendar: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
  sparkles: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9ZM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9ZM5 2l.6 1.4L7 4l-1.4.6L5 6l-.6-1.4L3 4l1.4-.6Z',
  palette: 'M12 22a10 10 0 1 1 10-10c0 2.2-1.8 3-3.5 3H16a2 2 0 0 0-1.5 3.3A2 2 0 0 1 12 22ZM7.5 10.5h.01M10.5 6.5h.01M15.5 7.5h.01',
  languages: 'M5 8l6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6',
  check: 'M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4 12 14.01l-3-3',
  send: 'M22 2 11 13M22 2l-7 20-4-9-9-4Z',
  shield: 'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1Z',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8ZM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  trending: 'M22 7 13.5 15.5 8.5 10.5 2 17M16 7h6v6',
  arrow: 'M5 12h14M12 5l7 7-7 7',
  mail: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM22 6l-10 7L2 6',
  heart: 'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z',
  comment: 'M7.9 20A9 9 0 1 0 4 16.1L2 22Z',
  key: 'M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4ZM16.5 7.5h.01',
};

function Icon({ name, size = 20, stroke = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  );
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

// One real slide of a template, as the app draws it.
function Slide({ layout, index = 0 }) {
  const slides = sampleSlides(layout);
  return <TemplateSlide layout={layout} slide={slides[index]} index={index} count={slides.length} kit={{ primary: '#0D519B', accent: '#0E9F9A' }} />;
}

// Elements marked data-reveal fade and rise in once they scroll into view; data-count
// numbers count up as they appear.
function useReveal(root) {
  useEffect(() => {
    const els = [...root.current.querySelectorAll('[data-reveal]')];
    const countUp = (el) => {
      const target = Number(el.dataset.count);
      if (reducedMotion()) { el.textContent = target; return; }
      const start = performance.now();
      const tick = (now) => {
        const p = clamp((now - start) / 1400);
        el.textContent = Math.round(target * (1 - (1 - p) ** 3));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const show = (el) => {
      el.classList.add('lp-in');
      el.querySelectorAll('[data-count]').forEach(countUp);
    };
    // Anything on screen or already scrolled past is shown, so a fast scroll or a jump to
    // a section never leaves content hidden above the viewport.
    let pending = els;
    let raf = 0;
    const check = () => {
      const line = window.innerHeight * 0.92;
      pending = pending.filter((el) => {
        if (el.getBoundingClientRect().top < line) { show(el); return false; }
        return true;
      });
      if (!pending.length) stop();
    };
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(check); };
    function stop() { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    check();
    return () => { cancelAnimationFrame(raf); stop(); };
  }, [root]);
}

const WORDS = ['carousels', 'reel scripts', 'captions'];

function RotatingWord() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reducedMotion()) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % WORDS.length), 2600);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="lp-rotor" aria-live="off">
      {WORDS.map((w, n) => <span key={w} className={`lp-rotor-word ${n === i ? 'on' : ''}`} aria-hidden={n !== i}>{w}</span>)}
      <span className="lp-rotor-size" aria-hidden="true">reel scripts</span>
    </span>
  );
}

const STEPS = [
  { icon: 'trending', eyebrow: 'Step 1', title: 'Pick this week’s topic', body: 'Your weekly plan suggests what is trending in health for your specialty, so you always know what to post next.' },
  { icon: 'sparkles', eyebrow: 'Step 2', title: 'Generate in your style', body: 'Choose a carousel or a reel. Grey Matter writes the slides, the script and a caption with keywords, in your colours.' },
  { icon: 'check', eyebrow: 'Step 3', title: 'Review and approve', body: 'Edit any line. Your reception team can draft for you and send it to your inbox for one-tap approval.' },
  { icon: 'send', eyebrow: 'Step 4', title: 'Export and post', body: 'Download the slides or send them straight to Instagram and Facebook. Your feed stays steady, week after week.' },
];

function StepVisual({ step }) {
  return (
    <div className="lp-device">
      <div className="lp-device-bar"><span /><span /><span /><em>Grey Matter</em></div>
      <div className="lp-device-body">
        <div className={`lp-scene ${step === 0 ? 'on' : ''}`}>
          <p className="lp-scene-kicker">This week · Cardiology</p>
          {['Winter walks with heart disease', 'Salt hidden in festive snacks', 'Know your blood pressure numbers'].map((t, i) => (
            <div key={t} className="lp-topic" style={{ '--i': i }}>
              <span className="lp-topic-day">{['Mon', 'Wed', 'Fri'][i]}</span>
              <span className="lp-topic-title">{t}</span>
              <span className="lp-chip-trend"><Icon name="trending" size={13} />Trending</span>
            </div>
          ))}
        </div>
        <div className={`lp-scene ${step === 1 ? 'on' : ''}`}>
          <p className="lp-scene-kicker">Generating · Carousel, 5 slides</p>
          <div className="lp-gen">
            {['Writing the slides', 'Matching your colours', 'Adding caption keywords'].map((t, i) => (
              <div key={t} className="lp-gen-row" style={{ '--i': i }}>
                <span className="lp-gen-dot"><Icon name="check" size={14} /></span>{t}
                <span className="lp-gen-bar"><span /></span>
              </div>
            ))}
          </div>
          <div className="lp-gen-preview"><Slide layout="vitals" /></div>
        </div>
        <div className={`lp-scene ${step === 2 ? 'on' : ''}`}>
          <div className="lp-review">
            <div className="lp-review-slide"><Slide layout="warm" /></div>
            <div className="lp-review-mail">
              <span className="lp-mail-ico"><Icon name="mail" size={16} /></span>
              <div><strong>2 posts are waiting for you</strong><span>From your reception team</span></div>
            </div>
            <div className="lp-approve"><Icon name="check" size={16} />Approved</div>
          </div>
        </div>
        <div className={`lp-scene ${step === 3 ? 'on' : ''}`}>
          <div className="lp-insta">
            <div className="lp-insta-head"><span className="lp-insta-av">AM</span><div><strong>dr.ananya.heart</strong><span>Mumbai</span></div></div>
            <div className="lp-insta-media"><Slide layout="guide" /></div>
            <div className="lp-insta-actions">
              <span className="lp-like"><Icon name="heart" size={18} /></span><Icon name="comment" size={18} /><Icon name="send" size={18} />
            </div>
            <p className="lp-insta-cap"><strong>dr.ananya.heart</strong> Cold mornings raise blood pressure. Here is how to keep walking safely this winter.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function HowItWorks() {
  const [active, setActive] = useState(0);
  const refs = useRef([]);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) setActive(Number(e.target.dataset.step));
    }), { rootMargin: '-45% 0px -45% 0px' });
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <section className="lp-how" id="how">
      <div className="lp-wrap">
        <div className="lp-head" data-reveal>
          <p className="lp-eyebrow">How it works</p>
          <h2 className="lp-h2">From idea to post in four steps</h2>
        </div>
        <div className="lp-how-grid">
          <div className="lp-how-steps">
            {STEPS.map((s, i) => (
              <div key={s.title} ref={(el) => { refs.current[i] = el; }} data-step={i} className={`lp-step ${active === i ? 'on' : ''}`}>
                <span className="lp-step-ico"><Icon name={s.icon} size={20} /></span>
                <p className="lp-step-eyebrow">{s.eyebrow}</p>
                <h3 className="lp-h3">{s.title}</h3>
                <p className="lp-body">{s.body}</p>
                <div className="lp-step-mobile"><StepVisual step={i} /></div>
              </div>
            ))}
          </div>
          <div className="lp-how-visual">
            <div className="lp-how-sticky">
              <StepVisual step={active} />
              <div className="lp-how-dots" aria-hidden="true">
                {STEPS.map((s, i) => <span key={s.title} className={active === i ? 'on' : ''} />)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const FEATURES = [
  { icon: 'calendar', title: 'A weekly plan for your specialty', body: 'Trending health topics picked for what you treat, ready in about a minute each week.', wide: true },
  { icon: 'palette', title: 'Your brand on every slide', body: 'Upload your logo and Grey Matter draws posts in its colours, with your name and clinic.' },
  { icon: 'languages', title: 'English, Hindi and Marathi', body: 'Written natively in each language, not translated word for word.' },
  { icon: 'users', title: 'Approvals by email', body: 'Your team drafts, you approve from your inbox. No logins to juggle.' },
  { icon: 'sparkles', title: 'Captions that get found', body: 'Every caption comes with keywords and hashtags chosen for the topic.' },
  { icon: 'shield', title: 'No patient data, ever', body: 'Grey Matter makes education content. It never asks for or stores patient records.', full: true },
];

// A card whose glow follows the pointer.
function Spot({ className = '', children, ...rest }) {
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--x', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--y', `${e.clientY - r.top}px`);
  };
  return <div className={`lp-spot ${className}`} onPointerMove={move} {...rest}>{children}</div>;
}

const PHRASES = [
  { lang: 'English', text: 'Walk 30 minutes a day for a healthier heart.' },
  { lang: 'हिन्दी', text: 'स्वस्थ दिल के लिए रोज़ 30 मिनट टहलें।' },
  { lang: 'मराठी', text: 'निरोगी हृदयासाठी दररोज ३० मिनिटे चाला.' },
];

function Languages() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || reducedMotion()) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % PHRASES.length), 2800);
    return () => clearInterval(t);
  }, [paused]);
  return (
    <section className="lp-lang">
      <div className="lp-wrap lp-lang-grid">
        <div data-reveal>
          <p className="lp-eyebrow">Languages</p>
          <h2 className="lp-h2">Speak to patients in the language they think in</h2>
          <p className="lp-lead">Every carousel and caption can be written natively in English, Hindi or Marathi, on the same topic and with the same design.</p>
        </div>
        <div className="lp-lang-card" data-reveal style={{ '--d': '120ms' }} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <div className="lp-lang-tabs" role="tablist" aria-label="Language">
            {PHRASES.map((p, n) => (
              <button key={p.lang} type="button" role="tab" aria-selected={n === i} className={n === i ? 'on' : ''} onClick={() => { setI(n); setPaused(true); }}>{p.lang}</button>
            ))}
            <span className="lp-lang-pill" style={{ transform: `translateX(${i * 100}%)` }} aria-hidden="true" />
          </div>
          <div className="lp-lang-stage">
            {PHRASES.map((p, n) => <p key={p.lang} className={`lp-lang-text ${n === i ? 'on' : ''}`} aria-hidden={n !== i}>{p.text}</p>)}
          </div>
          <div className="lp-lang-foot"><span className="lp-lang-av">AM</span>Dr. Ananya Mehta · Cardiologist</div>
        </div>
      </div>
    </section>
  );
}

// Pinned on wide screens: scrolling down slides the template row sideways.
function Templates() {
  const section = useRef(null);
  const track = useRef(null);
  useEffect(() => {
    const wide = window.matchMedia?.('(min-width: 900px)');
    if (!wide || reducedMotion()) return undefined;
    let raf = 0;
    const layout = () => {
      const s = section.current; const t = track.current;
      if (!s || !t) return;
      if (!wide.matches) { s.style.height = ''; t.style.transform = ''; return; }
      const distance = Math.max(0, t.scrollWidth - window.innerWidth);
      s.style.height = `${distance + window.innerHeight}px`;
      const p = clamp(-s.getBoundingClientRect().top / Math.max(1, distance));
      t.style.transform = `translate3d(${-p * distance}px, 0, 0)`;
    };
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(layout); };
    layout();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
  }, []);
  return (
    <section className="lp-tpl" ref={section} id="templates">
      <div className="lp-tpl-pin">
        <div className="lp-wrap lp-head lp-head-row" data-reveal>
          <div>
            <p className="lp-eyebrow">Templates</p>
            <h2 className="lp-h2">{TEMPLATE_KEYS.length} designs made for health content</h2>
          </div>
          <p className="lp-lead lp-tpl-lead">Every one adapts to your colours. Keep scrolling to see them all.</p>
        </div>
        <div className="lp-tpl-track" ref={track}>
          {TEMPLATE_KEYS.map((key, i) => (
            <figure key={key} className="lp-tpl-card" style={{ '--i': i }}>
              <div className="lp-tpl-slide"><Slide layout={key} /></div>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

// A button that leans toward the pointer.
function Magnetic({ to, className, children }) {
  const ref = useRef(null);
  const move = (e) => {
    if (reducedMotion()) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - (r.left + r.width / 2)) * 0.22;
    const y = (e.clientY - (r.top + r.height / 2)) * 0.3;
    ref.current.style.transform = `translate(${x}px, ${y}px)`;
  };
  const leave = () => { ref.current.style.transform = ''; };
  return <Link ref={ref} to={to} className={`${className} lp-magnetic`} onPointerMove={move} onPointerLeave={leave}>{children}</Link>;
}

export default function Landing() {
  const root = useRef(null);
  const hero = useRef(null);
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  useReveal(root);

  // Smooth in-page jumps; the page's scroll position drives the progress bar and hero depth.
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add('lp-smooth');
    let raf = 0;
    const update = () => {
      const y = window.scrollY;
      const max = Math.max(1, html.scrollHeight - window.innerHeight);
      root.current?.style.setProperty('--progress', String(y / max));
      root.current?.style.setProperty('--sy', String(Math.min(y, 900)));
      setScrolled(y > 12);
    };
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { html.classList.remove('lp-smooth'); cancelAnimationFrame(raf); window.removeEventListener('scroll', onScroll); };
  }, []);

  useEffect(() => { document.title = 'Grey Matter: patient-education content for doctors'; return () => { document.title = 'Grey Matter'; }; }, []);

  // The hero cards tilt and its glow follows the pointer.
  const heroMove = (e) => {
    if (reducedMotion()) return;
    const r = hero.current.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    hero.current.style.setProperty('--mx', nx.toFixed(3));
    hero.current.style.setProperty('--my', ny.toFixed(3));
    hero.current.style.setProperty('--gx', `${e.clientX - r.left}px`);
    hero.current.style.setProperty('--gy', `${e.clientY - r.top}px`);
  };

  const headline = ['Turn', 'what', 'you', 'know', 'into'];

  return (
    <div className="lp" ref={root}>
      <div className="lp-progress" aria-hidden="true" />

      <header className={`lp-nav ${scrolled ? 'scrolled' : ''} ${menu ? 'open' : ''}`}>
        <div className="lp-nav-inner">
          <a href="#top" className="lp-logo" aria-label="Grey Matter home"><img src="/assets/greymatter-lockup.png" alt="Grey Matter" /></a>
          <nav className="lp-links" aria-label="Sections">
            <a href="#how" onClick={() => setMenu(false)}>How it works</a>
            <a href="#features" onClick={() => setMenu(false)}>Features</a>
            <a href="#templates" onClick={() => setMenu(false)}>Templates</a>
          </nav>
          <div className="lp-nav-cta">
            <Link to="/login" className="lp-btn lp-btn-ghost">Log in</Link>
            <Link to="/register" className="lp-btn lp-btn-primary">Get started</Link>
          </div>
          <button type="button" className="lp-burger" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
            <span /><span />
          </button>
        </div>
      </header>

      <main>
        <section className="lp-hero" id="top" ref={hero} onPointerMove={heroMove}>
          <div className="lp-hero-bg" aria-hidden="true">
            <span className="lp-blob b1" /><span className="lp-blob b2" /><span className="lp-blob b3" />
            <span className="lp-grid" /><span className="lp-glow" />
          </div>
          <div className="lp-wrap lp-hero-grid">
            <div className="lp-hero-copy">
              <p className="lp-badge lp-rise" style={{ '--d': '0ms' }}><span className="lp-badge-dot" />Built for doctors in India</p>
              <h1 className="lp-h1">
                {headline.map((w, i) => <span key={w} className="lp-word" style={{ '--d': `${120 + i * 70}ms` }}>{w} </span>)}
                <span className="lp-word lp-word-rotor" style={{ '--d': '470ms' }}><RotatingWord />{' '}</span>
                <span className="lp-word" style={{ '--d': '540ms' }}>patients </span>
                <span className="lp-word" style={{ '--d': '610ms' }}>save.</span>
              </h1>
              <p className="lp-lead lp-rise" style={{ '--d': '700ms' }}>
                Grey Matter writes patient-education content for your specialty, in your colours, in English, Hindi or Marathi. You review it, approve it and post it.
              </p>
              <div className="lp-hero-cta lp-rise" style={{ '--d': '820ms' }}>
                <Magnetic to="/register" className="lp-btn lp-btn-primary lp-btn-lg">Get started free <Icon name="arrow" size={18} /></Magnetic>
                <a href="#how" className="lp-btn lp-btn-outline lp-btn-lg">See how it works</a>
              </div>
              <ul className="lp-trust lp-rise" style={{ '--d': '940ms' }}>
                <li><Icon name="shield" size={16} />Never stores patient data</li>
                <li><Icon name="key" size={16} />Sign in with an email code</li>
              </ul>
            </div>
            <div className="lp-hero-art" aria-hidden="true">
              <div className="lp-stack">
                <div className="lp-card c1"><Slide layout="circles" /></div>
                <div className="lp-card c2"><Slide layout="vitals" /></div>
                <div className="lp-card c3"><Slide layout="pastel" /></div>
                <div className="lp-float f1"><Icon name="check" size={16} />Approved by Dr. Mehta</div>
                <div className="lp-float f2"><Icon name="trending" size={16} />Trending in cardiology</div>
                <div className="lp-float f3"><span className="lp-heart"><Icon name="heart" size={15} /></span>Ready to post</div>
              </div>
            </div>
          </div>
          <a href="#how" className="lp-scroll-cue" aria-label="Scroll to how it works"><span /></a>
        </section>

        <section className="lp-marquee" aria-label="Specialties Grey Matter writes for">
          <div className="lp-marquee-track">
            {[0, 1].map((copy) => (
              <ul key={copy} aria-hidden={copy === 1}>
                {SPECIALIZATIONS.map((s) => <li key={s}><img src="/assets/greymatter-mark.png" alt="" />{s}</li>)}
              </ul>
            ))}
          </div>
        </section>

        <section className="lp-stats">
          <div className="lp-wrap lp-stats-grid">
            {[
              [SPECIALIZATIONS.length, '', 'specialties covered'],
              [TEMPLATE_KEYS.length, '', 'designed carousel templates'],
              [3, '', 'languages, written natively'],
              [1, ' min', 'to get your weekly plan'],
            ].map(([n, suffix, label], i) => (
              <div key={label} className="lp-stat" data-reveal style={{ '--d': `${i * 90}ms` }}>
                <span className="lp-stat-num"><span data-count={n}>0</span>{suffix}</span>
                <span className="lp-stat-label">{label}</span>
              </div>
            ))}
          </div>
        </section>

        <HowItWorks />

        <section className="lp-features" id="features">
          <div className="lp-wrap">
            <div className="lp-head" data-reveal>
              <p className="lp-eyebrow">Features</p>
              <h2 className="lp-h2">Everything a busy clinic needs to stay visible</h2>
            </div>
            <div className="lp-bento">
              {FEATURES.map((f, i) => (
                <Spot key={f.title} className={`lp-feature ${f.wide ? 'wide' : ''} ${f.full ? 'full' : ''}`} data-reveal style={{ '--d': `${i * 80}ms` }}>
                  <span className="lp-feature-ico"><Icon name={f.icon} size={22} /></span>
                  <h3 className="lp-h3">{f.title}</h3>
                  <p className="lp-body">{f.body}</p>
                  {i === 0 && (
                    <div className="lp-week" aria-hidden="true">
                      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, n) => (
                        <span key={d} className={`lp-week-day ${[0, 2, 4].includes(n) ? 'on' : ''}`} style={{ '--i': n }}>{d}</span>
                      ))}
                    </div>
                  )}
                  {f.full && (
                    <div className="lp-shield" aria-hidden="true"><span /><span /><span /></div>
                  )}
                </Spot>
              ))}
            </div>
          </div>
        </section>

        <Templates />

        <Languages />

        <section className="lp-cta">
          <div className="lp-wrap">
            <div className="lp-cta-panel" data-reveal>
              <span className="lp-cta-ring r1" aria-hidden="true" /><span className="lp-cta-ring r2" aria-hidden="true" />
              <img src="/assets/greymatter-mark.png" alt="" className="lp-cta-mark" />
              <h2 className="lp-h2 lp-on-dark">Your first posts are a few minutes away</h2>
              <p className="lp-lead lp-on-dark-2">Tell us your name and specialty. Grey Matter does the writing.</p>
              <div className="lp-hero-cta lp-center">
                <Magnetic to="/register" className="lp-btn lp-btn-white lp-btn-lg">Get started free <Icon name="arrow" size={18} /></Magnetic>
                <Link to="/login" className="lp-btn lp-btn-glass lp-btn-lg">Log in</Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-wrap lp-footer-row">
          <img src="/assets/greymatter-lockup.png" alt="Grey Matter" className="lp-footer-logo" />
          <p>Patient-education content for doctors. © {new Date().getFullYear()} Grey Matter.</p>
          <nav aria-label="Account"><Link to="/login">Log in</Link><Link to="/register">Get started</Link></nav>
        </div>
      </footer>
    </div>
  );
}
