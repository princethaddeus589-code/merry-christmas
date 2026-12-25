import { useEffect, useRef, useState } from "react";

// ===== EDIT HERE =====
const NAME = "Prince Thaddeus";
const WISH = "is wishing everyone a Merry Christmas";
// Positions are percentages of the photo. Add ?setup to your link, tap the photo, read the numbers.
const FIRE = { x: 38, y: 76, w: 22, h: 16 };          // bottom-centre of the flames, width, height
const CANDLES = [[35, 25], [40, 20], [57, 22]];       // top of each candle wick
const LIGHTS = [[80, 20], [88, 33], [74, 47], [91, 52], [82, 62], [77, 71], [23, 36], [52, 38], [66, 36]];
// =====================

const E = 659, F = 698, G = 784, C = 523, D = 587;
const SONG = [[E,1],[E,1],[E,2],[E,1],[E,1],[E,2],[E,1],[G,1],[C,1.5],[D,.5],[E,4],
  [F,1],[F,1],[F,1.5],[F,.5],[F,1],[E,1],[E,1],[E,.5],[E,.5],[E,1],[D,1],[D,1],[E,1],[D,2],[G,2]];
const BEAT = 0.27;

function Fire() {
  const ref = useRef(null);
  useEffect(() => {
    const g = ref.current.getContext("2d");
    let parts = [], frame;
    const draw = () => {
      g.clearRect(0, 0, 200, 200);
      g.globalCompositeOperation = "lighter";
      for (let i = 0; i < 5; i++)
        parts.push({ x: 100 + (Math.random() - 0.5) * 120, y: 180, r: 10 + Math.random() * 18, life: 1 });
      parts = parts.filter((p) => (p.life -= 0.022) > 0);
      for (const p of parts) {
        p.y -= 1.5 + Math.random() * 1.8;
        p.x += (100 - p.x) * 0.012 + (Math.random() - 0.5) * 2.5;
        const r = p.r * p.life;
        const c = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        c.addColorStop(0, `rgba(255,${Math.round(60 + 170 * p.life)},20,${p.life * 0.45})`);
        c.addColorStop(1, "rgba(255,40,0,0)");
        g.fillStyle = c;
        g.fillRect(p.x - r, p.y - r, r * 2, r * 2);
      }
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas ref={ref} width="200" height="200" className="fire"
    style={{ left: `${FIRE.x - FIRE.w / 2}%`, top: `${FIRE.y - FIRE.h}%`, width: `${FIRE.w}%`, height: `${FIRE.h}%` }} />;
}

export default function App() {
  const [open, setOpen] = useState(false);
  const [lit, setLit] = useState(CANDLES.map(() => false));
  const [spot, setSpot] = useState("");
  const audio = useRef(null);
  const loop = useRef(null);
  const setup = window.location.search.includes("setup");
  const count = lit.filter(Boolean).length;

  useEffect(() => () => clearTimeout(loop.current), []);

  function tone(freq, at, length, volume, type = "sine") {
    const ctx = audio.current, t = ctx.currentTime + at;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + length);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + length);
  }

  function playSong(delay) {
    let at = delay;
    SONG.forEach(([note, beats]) => {
      tone(note, at, beats * BEAT + 0.25, 0.09);
      tone(note * 2, at, 0.3, 0.025);
      at += beats * BEAT;
    });
    loop.current = setTimeout(() => playSong(0), (at + 1) * 1000);
  }

  function knock() {
    if (open) return;
    audio.current = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.35, 0.7].forEach((at) => { tone(110, at, 0.18, 0.7, "triangle"); tone(70, at, 0.25, 0.6); });
    playSong(2.5);
    setOpen(true);
  }

  function toggle(i) {
    tone([1047, 1319, 1568][i % 3] * (lit[i] ? 0.5 : 1), 0, 1.4, 0.1);
    setLit(lit.map((v, n) => (n === i ? !v : v)));
  }

  function find(e) {
    if (!setup) return;
    const r = e.currentTarget.getBoundingClientRect();
    setSpot(`x: ${Math.round(((e.clientX - r.left) / r.width) * 100)}, y: ${Math.round(((e.clientY - r.top) / r.height) * 100)}`);
  }

  return (
    <main className={open ? "open" : ""}>
      <div className="photo" onClick={find}>
        <img src="/room.jpg" alt="Living room decorated for Christmas" style={{ filter: `brightness(${0.6 + count * 0.14})` }} />
        <Fire />
        <div className="firelight" style={{ left: `${FIRE.x}%`, top: `${FIRE.y - FIRE.h / 2}%` }} />
        {LIGHTS.map(([x, y], i) => (
          <i key={i} className="twinkle" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.37}s` }} />
        ))}
        {CANDLES.map(([x, y], i) => (
          <button key={i} className={`candle ${lit[i] ? "on" : ""}`} style={{ left: `${x}%`, top: `${y}%` }}
            aria-label={`Candle ${i + 1}`} aria-pressed={lit[i]} onClick={() => toggle(i)}>
            <span />
          </button>
        ))}
      </div>

      {count > 0 && (
        <div className="wish" aria-live="polite">
          <h1>{[...NAME].map((ch, i) => <span key={i} style={{ animationDelay: `${i * 0.08}s` }}>{ch}</span>)}</h1>
          <p>{WISH}</p>
        </div>
      )}
      {open && count === 0 && <p className="hint">Tap a candle</p>}
      {setup && spot && <output>{spot}</output>}

      <div className="door" onClick={knock}>
        <p>Tap to knock</p>
      </div>
    </main>
  );
}
