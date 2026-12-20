import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { animate, motion, useMotionValue, useMotionValueEvent } from 'motion/react';
import '@fontsource/space-grotesk/400.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/600.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/jetbrains-mono/400.css';
import './styles.css';
import { profile, createVCard } from './data/profile.js';

const icons = {
  external: <><path d="M7 17 17 7M8 7h9v9" /></>,
  command: <path d="M9 7V5a2 2 0 1 0-2 2h10a2 2 0 1 0-2-2v14a2 2 0 1 0 2-2H7a2 2 0 1 0 2 2V7Z" />,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>,
  contact: <><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" /></>,
  check: <path d="m5 12 4 4L19 6" />,
};

function Icon({ name }) {
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>;
}

const sun = 'M12 5 C15.87 5 19 8.13 19 12 C19 15.87 15.87 19 12 19 C8.13 19 5 15.87 5 12 C5 8.13 8.13 5 12 5 Z';
const moon = 'M12 5 C9 10 13 16 19 15 C17.5 18 15 19 12 19 C8.13 19 5 15.87 5 12 C5 8.13 8.13 5 12 5 Z';

function ThemeIcon({ theme, reduced }) {
  return <svg className="theme-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <motion.path initial={false} animate={{ d: theme === 'dark' ? moon : sun }} transition={{ duration: reduced ? 0 : 0.35 }} />
    <motion.g initial={false} animate={{ opacity: theme === 'light' ? 1 : 0, rotate: theme === 'light' ? 0 : -45 }} transition={{ duration: reduced ? 0 : 0.3 }} style={{ transformOrigin: '12px 12px' }}>
      <path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.5 1.5m12.6 12.6 1.5 1.5m0-15.6-1.5 1.5M5.7 18.3l-1.5 1.5" />
    </motion.g>
  </svg>;
}

function StrapRibbon({ spin }) {
  const svg = useRef(null);
  const strands = useRef([]);
  function windRibbon(degrees) {
    const paths = strands.current;
    if (!paths.length) return;
    const radians = degrees * Math.PI / 180;
    const edges = [[], []];
    const lines = [[], [], []];
    for (let i = 0; i <= 80; i++) {
      const t = i / 80;
      const half = 12 * Math.cos(radians * t);
      const width = Math.abs(half);
      const y = 96 * t;
      edges[0].push(`${13 - width},${y}`);
      edges[1].push(`${13 + width},${y}`);
      [-0.65, 0, 0.65].forEach((fraction, index) => lines[index].push(`${13 + fraction * half},${y}`));
    }
    paths[0].setAttribute('d', `M${edges[0].join(' L')} L${edges[1].reverse().join(' L')} Z`);
    lines.forEach((line, index) => paths[index + 1].setAttribute('d', `M${line.join(' L')}`));
  }
  useLayoutEffect(() => {
    strands.current = [...svg.current.querySelectorAll('path')];
    windRibbon(spin.get());
  }, [spin]);
  useMotionValueEvent(spin, 'change', windRibbon);
  return <svg ref={svg} viewBox="0 0 26 96" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="ribbon-shade" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stopColor="var(--strap-edge)" /><stop offset=".35" stopColor="var(--strap)" />
      <stop offset=".7" stopColor="var(--strap)" /><stop offset="1" stopColor="var(--strap-edge)" />
    </linearGradient></defs>
    <path className="ribbon-body" d="M1,0 L1,96 L25,96 L25,0 Z" />
    <path className="ribbon-strand" d="M5,0 L5,96" />
    <path className="ribbon-strand" d="M13,0 L13,96" />
    <path className="ribbon-strand" d="M21,0 L21,96" />
  </svg>;
}

async function copyText(value) {
  try {
    if (!navigator.clipboard) throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(value);
  } catch {
    const previous = document.activeElement;
    const field = document.createElement('textarea');
    field.value = value;
    field.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    document.body.appendChild(field);
    field.select();
    let copied;
    try { copied = document.execCommand('copy'); }
    finally {
      field.remove();
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    }
    if (!copied) throw new Error('Copy failed');
  }
}

function saveContact() {
  const url = URL.createObjectURL(new Blob([createVCard(profile)], { type: 'text/vcard;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'veer-verma.vcf';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);
  return reduced;
}

function DecodedName({ reduced }) {
  const [name, setName] = useState(profile.name);
  useEffect(() => {
    if (reduced) { setName(profile.name); return; }
    let frame;
    let start;
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const tick = (time) => {
      if (start === undefined) start = time;
      const progress = Math.min((time - start) / 600, 1);
      const settled = Math.floor(progress * profile.name.length);
      setName([...profile.name].map((letter, index) => {
        if (index < settled || letter === ' ') return letter;
        const random = letters[Math.floor(Math.random() * letters.length)];
        return letter === letter.toLowerCase() ? random.toLowerCase() : random;
      }).join(''));
      if (progress < 1) frame = requestAnimationFrame(tick);
      else setName(profile.name);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduced]);
  return <h1 id="profile-name" aria-label={profile.name}><span aria-hidden="true">{name}</span></h1>;
}

const istFormat = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

function IstClock() {
  const [time, setTime] = useState(() => istFormat.format(new Date()));
  useEffect(() => {
    const update = () => setTime(istFormat.format(new Date()));
    const interval = window.setInterval(update, 1000);
    document.addEventListener('visibilitychange', update);
    return () => { window.clearInterval(interval); document.removeEventListener('visibilitychange', update); };
  }, []);
  return <span className="ist-clock" aria-label={`India time ${time}`}><time dateTime={time}>{time}</time> IST</span>;
}

function Avatar() {
  const [failed, setFailed] = useState(false);
  return <div className="avatar">
    {failed ? <span role="img" aria-label={`Portrait of ${profile.name}`}>VV</span> :
      <img src={`${import.meta.env.BASE_URL}profile.jpg`} alt={`Portrait of ${profile.name}`} width="290" height="240" draggable="false" onError={() => setFailed(true)} />}
  </div>;
}

function CommandPalette({ actions, onClose }) {
  const dialog = useRef(null);
  const input = useRef(null);
  const backButton = useRef(null);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const [menu, setMenu] = useState(null);
  const filtered = useMemo(() => (menu?.tips ? [] : menu?.children ?? actions).filter(action => action.label.toLowerCase().includes(query.trim().toLowerCase())), [actions, menu, query]);
  useLayoutEffect(() => {
    const element = dialog.current;
    const previous = document.activeElement;
    element.showModal();
    input.current.focus();
    return () => {
      element.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
  useLayoutEffect(() => {
    if (menu?.tips) backButton.current?.focus();
    else input.current?.focus();
  }, [menu]);
  function run(action) {
    if (!action) return;
    if (action.children || action.tips) {
      setMenu(action);
      setQuery('');
      setSelected(0);
      input.current.focus();
      return;
    }
    flushSync(onClose);
    action.run();
  }
  function back() { setMenu(null); setQuery(''); setSelected(0); input.current.focus(); }
  function cancel() { if (menu) back(); else onClose(); }
  function handleKey(event) {
    if (menu && event.target === input.current && !query && (event.key === 'Backspace' || event.key === 'ArrowLeft')) {
      event.preventDefault();
      back();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (filtered.length) setSelected(index => (index + (event.key === 'ArrowDown' ? 1 : -1) + filtered.length) % filtered.length);
    } else if (event.key === 'Enter' && event.target === input.current) {
      event.preventDefault();
      run(filtered[selected]);
    } else if (event.key === 'Tab') {
      const focusable = [...dialog.current.querySelectorAll('button, input:not([hidden])')];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  }
  return <dialog ref={dialog} className="command-dialog" aria-modal="true" aria-labelledby="palette-title" onKeyDown={handleKey}
    onCancel={event => { event.preventDefault(); cancel(); }} onClick={event => { if (event.target === dialog.current) onClose(); }}>
    <div className="palette-content">
      <div className="palette-header"><h2 id="palette-title">{menu ? menu.label : 'Command palette'}</h2><button ref={backButton} type="button" className="close-palette" onClick={cancel} aria-label={menu ? 'Back to commands' : 'Close command palette'}>{menu ? 'Back' : 'Esc'}</button></div>
      <input ref={input} hidden={Boolean(menu?.tips)} value={query} onChange={event => { setQuery(event.target.value); setSelected(0); }} placeholder="Search actions…"
        aria-label="Search actions" role="combobox" aria-expanded="true" aria-controls="palette-options" aria-autocomplete="list"
        aria-activedescendant={filtered[selected] ? `command-${filtered[selected].id}` : undefined} />
      <div id="palette-options" role="listbox" aria-label="Actions" className="palette-options">
        {filtered.map((action, index) => <div key={action.id} id={`command-${action.id}`} role="option" aria-selected={index === selected}
          className="palette-option" onMouseDown={event => event.preventDefault()} onMouseMove={() => setSelected(index)} onClick={() => run(action)}>
          <Icon name={action.icon} />{action.label}
        </div>)}
      </div>
      {menu?.tips ? <ul className="tips-list">{menu.tips.map(tip => <li key={tip}>{tip}</li>)}</ul> :
        !filtered.length && <p className="empty-results">No matching actions.</p>}
    </div>
  </dialog>;
}

function RotateCursor() {
  const cursor = useRef(null);
  useEffect(() => {
    const element = cursor.current;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const hide = () => element.classList.remove('visible');
    const move = (event) => {
      if (!fine.matches || event.pointerType !== 'mouse' || event.buttons || !event.target.closest?.('.spin-edge')) {
        hide();
        return;
      }
      element.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
      element.classList.add('visible');
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerdown', hide);
    document.documentElement.addEventListener('pointerleave', hide);
    window.addEventListener('blur', hide);
    fine.addEventListener('change', hide);
    return () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerdown', hide);
      document.documentElement.removeEventListener('pointerleave', hide);
      window.removeEventListener('blur', hide);
      fine.removeEventListener('change', hide);
    };
  }, []);
  return <div ref={cursor} className="rotate-cursor" aria-hidden="true">
    <svg viewBox="0 0 32 32" fill="none">
      <circle cx="16" cy="16" r="11" />
      <path d="M12 12a5.7 5.7 0 0 1 9.6 4M21.6 12.5v4h-4M20 20a5.7 5.7 0 0 1-9.6-4M10.4 19.5v-4h4" />
    </svg>
  </div>;
}

function App() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme);
  const [toast, setToast] = useState('');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [pulled, setPulled] = useState(false);
  const pointerDrag = useRef(null);
  const spinDrag = useRef(null);
  const restingSpin = useRef(0);
  const clickStart = useRef(null);
  const moved = useRef(false);
  const [flipped, setFlipped] = useState(false);
  const [spinSettled, setSpinSettled] = useState(true);
  const [hasFlipped, setHasFlipped] = useState(false);
  function flipBadge() {
    setHasFlipped(true);
    const next = !flipped;
    setFlipped(next);
    if (!reduced) {
      spinAngle.stop();
      setSpinSettled(false);
      const face = next ? 180 : 0;
      const target = face;
      restingSpin.current = target;
      animate(spinAngle, target, { duration: 0.6, ease: [0.22, 1, 0.36, 1], onComplete: () => setSpinSettled(true) });
    }
  }
  const hanger = useRef(null);
  const [sceneFit, setSceneFit] = useState({ scale: 1, top: 0 });
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  const spinAngle = useMotionValue(0);
  const strapHeight = useMotionValue(96);
  const strapAngle = useMotionValue(0);
  const strapTransform = useMotionValue('rotate(0deg) scaleY(1)');
  function updateStrap() {
    const x = dragX.get();
    const height = strapHeight.get();
    const y = height + dragY.get();
    const angle = -Math.atan2(x, y) * 180 / Math.PI;
    strapAngle.set(angle);
    strapTransform.set(`rotate(${angle}deg) scaleY(${Math.hypot(x, y) / height})`);
  }
  useMotionValueEvent(dragX, 'change', updateStrap);
  useMotionValueEvent(dragY, 'change', updateStrap);
  useMotionValueEvent(strapHeight, 'change', updateStrap);
  useLayoutEffect(() => {
    const fitScene = () => {
      if (!hanger.current) return;
      const width = document.documentElement.clientWidth;
      const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
      const height = 108 + hanger.current.offsetHeight;
      let top = 0;
      let scale = Math.min(1, Math.max(1, width - 24) / 340, Math.max(1, viewportHeight - 16) / height);
      // Reserve a control row only on exceptionally short, narrow screens.
      if (108 * scale < 60 && width / 2 + 170 * scale > width - 120) {
        top = 60;
        scale = Math.min(scale, Math.max(1, viewportHeight - top - 16) / height);
      }
      setSceneFit(previous => previous.scale === scale && previous.top === top ? previous : { scale, top });
    };
    fitScene();
    const observer = new ResizeObserver(fitScene);
    if (hanger.current) observer.observe(hanger.current);
    window.addEventListener('resize', fitScene);
    window.visualViewport?.addEventListener('resize', fitScene);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', fitScene);
      window.visualViewport?.removeEventListener('resize', fitScene);
    };
  }, []);
  const themeButton = useRef(null);
  const timer = useRef(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    dragX.set(6);
    const swing = animate(dragX, 0, { type: 'spring', stiffness: 100, damping: 8, mass: 0.8 });
    return () => swing.stop();
  }, [reduced, dragX]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    const shortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen(open => !open);
      }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    const update = () => {
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('profile-theme', next); } catch {}
      setTheme(next);
    };
    if (document.startViewTransition && !reduced) {
      const rect = themeButton.current.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const transition = document.startViewTransition(() => flushSync(update));
      transition.ready.then(() => {
        document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 450, easing: 'cubic-bezier(.22,1,.36,1)', pseudoElement: '::view-transition-new(root)' });
      }).catch(() => {});
    } else {
      if (!reduced) document.documentElement.classList.add('theme-fade');
      update();
      window.setTimeout(() => document.documentElement.classList.remove('theme-fade'), 200);
    }
  }

  async function copyEmail() {
    let message = 'Copied';
    try { await copyText(profile.email); } catch { message = 'Could not copy email'; }
    setToast(message);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(''), 2200);
  }

  const commands = [
    { id: 'tips', label: 'Tips', icon: 'command', tips: ['Drag the badge', 'Pull down to switch theme', 'Click to flip', 'Ctrl+K for actions'] },
    { id: 'copy', label: 'Copy email', icon: 'copy', run: copyEmail },
    { id: 'save', label: 'Save contact', icon: 'contact', run: saveContact },
    { id: 'portfolio', label: 'Open portfolio', icon: 'external', run: () => window.open(profile.portfolio, '_blank', 'noopener,noreferrer') },
    { id: 'theme', label: 'Toggle theme', icon: 'command', run: toggleTheme },
    { id: 'hire', label: 'Hire Veer', icon: 'external', children: [
      { id: 'hire-email', label: 'Email', icon: 'external', run: () => { window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent("Let's talk")}`; } },
      { id: 'hire-whatsapp', label: 'WhatsApp', icon: 'external', run: () => window.open(`https://wa.me/917983773466?text=${encodeURIComponent('Hi Veer, I saw your profile card.')}`, '_blank', 'noopener,noreferrer') },
    ] },
  ];

  function startDrag(event) {
    if (event.button !== 0 || event.target.closest('button, a, input, dialog')) return;
    clickStart.current = { x: event.clientX, y: event.clientY };
    moved.current = false;
    if (reduced) return;
    if (event.target.closest('.spin-edge')) {
      spinAngle.stop();
      spinDrag.current = { id: event.pointerId, x: event.clientX, angle: spinAngle.get(), rest: restingSpin.current };
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    dragX.stop();
    dragY.stop();
    const anchor = document.querySelector('.strap-anchor').getBoundingClientRect();
    const topX = anchor.left + anchor.width / 2;
    const topY = anchor.top;
    const angle = strapAngle.get() * Math.PI / 180;
    const scale = sceneFit.scale;
    const dx = (event.clientX - topX) / scale - dragX.get();
    const dy = (event.clientY - topY) / scale - strapHeight.get() - dragY.get();
    pointerDrag.current = {
      id: event.pointerId, startY: event.clientY, topX, topY, scale,
      gx: Math.cos(angle) * dx + Math.sin(angle) * dy,
      gy: -Math.sin(angle) * dx + Math.cos(angle) * dy,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event) {
    if (clickStart.current && Math.hypot(event.clientX - clickStart.current.x, event.clientY - clickStart.current.y) > 6) moved.current = true;
    const spin = spinDrag.current;
    if (spin && spin.id === event.pointerId) {
      if (moved.current) {
        if (!spin.started) { spin.started = true; setSpinSettled(false); }
        const initial = spin.angle - spin.rest;
        const raw = Math.sign(initial) * 540 * Math.expm1(Math.abs(initial) / 540) +
          (event.clientX - spin.x) * 5 / sceneFit.scale;
        const tension = Math.sign(raw) * 540 * Math.log1p(Math.abs(raw) / 540);
        spinAngle.set(spin.rest + tension);
      }
      return;
    }
    const grab = pointerDrag.current;
    if (!grab || grab.id !== event.pointerId) return;
    const px = (event.clientX - grab.topX) / grab.scale;
    const py = (event.clientY - grab.topY) / grab.scale;
    const length = Math.max(1, Math.sqrt(Math.max(0, px * px + py * py - grab.gx * grab.gx)) - grab.gy);
    const angle = Math.atan2(py, px) - Math.atan2(length + grab.gy, grab.gx);
    dragX.set(-Math.sin(angle) * length);
    dragY.set(Math.cos(angle) * length - strapHeight.get());
  }

  function finishDrag(event) {
    clickStart.current = null;
    if (event.type === 'pointercancel') moved.current = true;
    const spin = spinDrag.current;
    if (spin && spin.id === event.pointerId) {
      spinDrag.current = null;
      if (moved.current) {
        setHasFlipped(true);
        const wound = Math.abs(spinAngle.get() - spin.rest);
        const stiffness = Math.min(240, 105 + wound / 24);
        animate(spinAngle, spin.rest, { type: 'spring', stiffness, damping: 1.7 * Math.sqrt(stiffness), mass: 1, velocity: 0, onComplete: () => setSpinSettled(true) });
      }
      return;
    }
    const grab = pointerDrag.current;
    if (!grab || grab.id !== event.pointerId) return;
    pointerDrag.current = null;
    const pull = event.clientY - grab.startY;
    if (event.type === 'pointerup' && pull > 70) toggleTheme();
    if (pull > 15) setPulled(true);
    const spring = { type: 'spring', stiffness: 120, damping: 17, mass: 0.9 };
    animate(dragX, 0, spring);
    animate(dragY, 0, spring);
  }

  return <>
    <div className="page-controls" aria-label="Page controls">
      <button className="palette-trigger" type="button" aria-label="Open command palette" aria-haspopup="dialog" onClick={() => setPaletteOpen(true)}><kbd>Ctrl K</kbd><span className="touch-command"><Icon name="command" /></span></button>
      <button ref={themeButton} className="theme-toggle" type="button" aria-label="Light theme" aria-pressed={theme === 'light'} onClick={toggleTheme}><ThemeIcon theme={theme} reduced={reduced} /></button>
    </div>
    <main className="stage" style={{ '--scene-scale': sceneFit.scale, '--scene-top': `${sceneFit.top}px` }}>
    <div className="badge-scene">
    <div className="strap-anchor" aria-hidden="true"><motion.div className="strap" style={{ transform: strapTransform, transformOrigin: '50% 0%' }}><StrapRibbon spin={spinAngle} /></motion.div></div>
    <div className="badge-hanger" ref={hanger}>
      <motion.div className="badge-grip" tabIndex={0} role="group" aria-label={flipped ? 'ID badge back. Press Enter or Space to flip.' : 'ID badge front. Press Enter or Space to flip.'}
        onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={finishDrag} onPointerCancel={finishDrag}
        onClick={event => { if (!moved.current && !event.target.closest('button, a, input')) flipBadge(); moved.current = false; }}
        onKeyDown={event => {
          if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            flipBadge();
          }
        }}
        style={{ x: dragX, y: dragY, rotate: strapAngle, transformOrigin: '50% -12px' }}>
      <motion.div className="clip" aria-hidden="true" style={{ x: '-50%', rotateY: reduced ? 0 : spinAngle }}><span /><em className={pulled || reduced ? 'pull-hint hidden' : 'pull-hint'}>pull ↓</em></motion.div>
      <span className="spin-edge spin-left" aria-hidden="true" />
      <span className="spin-edge spin-right" aria-hidden="true" />
      <motion.div className={`badge-faces${flipped ? ' flipped' : ''}${spinSettled ? ' is-settled' : ''}`} style={{ rotateY: reduced || spinSettled ? 0 : spinAngle }}>
      <div className="card-edge edge-left" aria-hidden="true" /><div className="card-edge edge-right" aria-hidden="true" />
      <div className="card-edge edge-top" aria-hidden="true" /><div className="card-edge edge-bottom" aria-hidden="true" />
      <article className="profile-card badge-front" aria-labelledby="profile-name" inert={flipped} aria-hidden={flipped}>
        <div className="availability"><span className="status-dot" aria-hidden="true" />{profile.status}<IstClock /></div>
        <Avatar />
        <section className="identity"><DecodedName reduced={reduced} /><p className="role">{profile.role}</p></section>
        <section className="skills" aria-label="Skills"><ul>{profile.skills.map((skill) => <li key={skill}>{skill}</li>)}</ul></section>
        <section className="actions" aria-label="Contact and portfolio">
        <div className="secondary-actions">
          <button className="primary" type="button" onClick={saveContact}>Save contact</button>
          <button type="button" onClick={copyEmail}>Copy email</button>
        </div>
        <a className="portfolio-link" href={profile.portfolio} target="_blank" rel="noopener noreferrer"><span>Portfolio</span><span className="portfolio-url">{new URL(profile.portfolio).hostname}</span><span aria-hidden="true">↗</span></a>
        </section>
        <footer className="badge-footer"><div className="barcode" aria-hidden="true" /><a href={`mailto:${profile.email}`}>{profile.email}</a><span className={hasFlipped ? 'flip-hint dismissed' : 'flip-hint'} aria-hidden="true">click to flip</span></footer>
      </article>
      <section className="profile-card badge-back" aria-label="Badge back" inert={!flipped} aria-hidden={!flipped}>
        <div className="qr-tile"><img src={`${import.meta.env.BASE_URL}portfolio-qr.svg`} alt="QR code for Veer Verma’s portfolio" width="144" height="144" /></div>
        <span className="scan-label">Scan to open</span>
        <p className="back-bio">AI engineer: full stack to build it, GenAI to make it smart.</p>
        <div className="back-contacts">
          <a className="primary" href={`mailto:${profile.email}`}>Email</a>
          <a href="https://wa.me/917983773466" target="_blank" rel="noopener noreferrer">WhatsApp</a>
        </div>
        <p className="badge-signature">Authorised: Full Stack + Gen AI.</p>
      </section>
      </motion.div>
      </motion.div>
    </div>
    </div>
    </main>
    <RotateCursor />
    {paletteOpen && <CommandPalette actions={commands} onClose={() => setPaletteOpen(false)} />}
    <div className={`toast${toast ? ' visible' : ''}`} role="status" aria-live="polite" aria-atomic="true">{toast && <><Icon name="check" />{toast}</>}</div>
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
