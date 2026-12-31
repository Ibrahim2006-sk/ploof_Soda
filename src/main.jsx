import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import '@fontsource/bagel-fat-one';
import '@fontsource-variable/figtree';
import './styles.css';
import { Store } from './lib.jsx';
import { Nav, Cart, Footer } from './components/Chrome.jsx';
import Hero from './components/Hero.jsx';
import Flip from './components/Flip.jsx';
import Ring from './components/Ring.jsx';
import { Shop, PackBuilder } from './components/Shop.jsx';
import { Story, Origin, Reviews, Faq } from './components/Story.jsx';
import { Drink, Checkout, Track, Admin } from './pages/Pages.jsx';
gsap.registerPlugin(ScrollTrigger);

let lenis;
function useSmooth() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    lenis = new Lenis({ lerp: 0.1 }); lenis.on('scroll', ScrollTrigger.update);
    const tick = (t) => lenis.raf(t * 1000);
    gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(tick); lenis.destroy(); lenis = null; };
  }, []);
}

function Scroll() {
  const { pathname, hash, key } = useLocation();
  useEffect(() => {
    const t = setTimeout(() => {
      const el = hash && document.querySelector(hash);
      if (lenis) lenis.scrollTo(el || 0, { immediate: !el, force: true });
      else el ? el.scrollIntoView() : scrollTo(0, 0);
    }, 60);
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))), { threshold: 0.12 });
    const watch = () => document.querySelectorAll('.reveal:not(.in)').forEach((el) => io.observe(el));
    watch();
    const mo = new MutationObserver(watch); mo.observe(document.body, { childList: true, subtree: true });
    return () => { clearTimeout(t); io.disconnect(); mo.disconnect(); };
  }, [pathname, hash, key]);
  return null;
}

// Bubble trail that follows the pointer.
function Bubbles() {
  useEffect(() => {
    if (!matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
    let last = 0;
    const move = (e) => {
      if (e.timeStamp - last < 70) return; last = e.timeStamp;
      const b = document.createElement('i'); b.className = 'bubble';
      const s = 6 + Math.random() * 16;
      b.style.cssText = `left:${e.clientX - s / 2}px;top:${e.clientY - s / 2}px;width:${s}px;height:${s}px`;
      document.body.append(b); b.onanimationend = () => b.remove();
    };
    addEventListener('pointermove', move);
    return () => removeEventListener('pointermove', move);
  }, []);
  return null;
}

const Home = () => (
  <main>
    <Hero /><Flip />
    <div className="ticker marquee small"><div>{[0, 1].map((k) => <span key={k}>{'MANGO ✺ NIMBU ✺ JAMUN ✺ KOKUM ✺ LITCHI ✺ '.repeat(3)}</span>)}</div></div>
    <Shop /><PackBuilder /><Ring /><Story /><Origin /><Reviews /><Faq />
  </main>
);

function App() {
  useSmooth();
  return (
    <Store>
      <Scroll /><Bubbles /><Nav />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/drink/:slug" element={<Drink />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/track" element={<Track />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<main className="page center"><h1>Nothing fizzing here.</h1></main>} />
      </Routes>
      <Footer /><Cart />
    </Store>
  );
}
createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
