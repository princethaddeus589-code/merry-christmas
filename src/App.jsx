import { useRef, useState } from "react";

// EDIT YOUR WORDS HERE
const NAME = "Prince Thaddeus";
const WISH = "May your home be full of light, peace and joy.";

const CANDLES = [
  { x: 62, h: 70, note: 523 },
  { x: 100, h: 98, note: 659 },
  { x: 138, h: 56, note: 784 },
];
const BULBS = [[268,208],[292,222],[250,262],[282,272],[312,282],[232,320],[264,332],[298,340],[334,346],[214,382],[248,394],[286,402],[322,406],[352,400]];
const BAUBLES = [[280,245],[256,300],[308,312],[236,362],[290,372],[338,376]];
const SNOW = Array.from({ length: 28 }, (_, i) => ({
  x: 34 + ((i * 47) % 122), y: 84 + ((i * 29) % 40), d: 3 + (i % 5), r: 1 + (i % 3) * 0.6,
}));

export default function App() {
  const [lit, setLit] = useState([false, false, false]);
  const audio = useRef(null);
  const count = lit.filter(Boolean).length;
  const done = count === 3;

  function chime(freq) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio.current ||= new Ctx();
    const ctx = audio.current;
    ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.4);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.4);
  }

  function light(i) {
    if (lit[i]) return;
    chime(CANDLES[i].note);
    setLit(lit.map((v, n) => v || n === i));
  }

  async function share() {
    const data = { title: `Merry Christmas from ${NAME}`, url: window.location.href };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(data.url);
        alert("Link copied");
      }
    } catch { /* the person closed the share menu */ }
  }

  return (
    <main className={`stage lit-${count}`}>
      <header aria-live="polite">
        {done ? (
          <div className="wish">
            <h1>Merry Christmas</h1>
            <p><strong>{NAME}</strong> is wishing everyone a merry Christmas.</p>
            <p>{WISH}</p>
          </div>
        ) : (
          <p className="hint">{["Tap a candle to light the room", "Lovely. Light another one", "One more candle to go"][count]}</p>
        )}
      </header>

      <svg viewBox="0 0 390 540" preserveAspectRatio="xMidYMax meet">
        <defs>
          <radialGradient id="glow">
            <stop offset="0" stopColor="#ffc46b" stopOpacity=".65" />
            <stop offset="1" stopColor="#ffc46b" stopOpacity="0" />
          </radialGradient>
          <clipPath id="pane"><rect x="34" y="84" width="122" height="150" /></clipPath>
        </defs>

        <g className="room">
          {/* floor and rug */}
          <rect x="-200" y="450" width="790" height="200" fill="#4a2c22" />
          <ellipse cx="200" cy="488" rx="180" ry="34" fill="#8f1d2c" stroke="#f3e9d2" strokeWidth="5" />

          {/* window with snow */}
          <rect x="34" y="84" width="122" height="150" fill="#1c3566" />
          <g clipPath="url(#pane)">
            <circle cx="128" cy="112" r="13" fill="#f6f1d5" />
            <path d="M34 210 70 178l30 26 26-20 30 28v22H34Z" fill="#dfe8f5" />
            {SNOW.map((s, i) => (
              <circle key={i} className="flake" cx={s.x} cy={s.y} r={s.r} fill="#fff"
                style={{ animationDuration: `${s.d}s`, animationDelay: `-${i % 7}s` }} />
            ))}
          </g>
          <path d="M34 84h122v150H34ZM95 84v150M34 159h122" fill="none" stroke="#f3e9d2" strokeWidth="7" />

          {/* tree */}
          <rect x="274" y="420" width="24" height="45" fill="#5b3a24" />
          <path d="M286 150 232 250h28l-58 90h30l-52 92h212l-52-92h30l-58-90h28Z" fill="#17563a" />

          {/* gifts */}
          <path d="M210 432h48v42h-48ZM316 442h54v34h-54Z" fill="#a32435" />
          <path d="M234 432v42M343 442v34" stroke="#e8c372" strokeWidth="7" />

          {/* table */}
          <path d="M55 380 45 478M145 380l10 98" stroke="#6e3f2a" strokeWidth="9" />
          <rect x="28" y="368" width="144" height="16" rx="6" fill="#8b5335" />
        </g>

        {/* tree decorations: appear with the second candle */}
        <g className="tree-lights">
          {BAUBLES.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="8" fill={i % 2 ? "#d9364c" : "#f3e9d2"} />)}
          {BULBS.map(([x, y], i) => (
            <circle key={i} className="bulb" cx={x} cy={y} r="4" fill="#ffd978" style={{ animationDelay: `${(i % 4) * 0.4}s` }} />
          ))}
        </g>

        <path className="star" d="m286 118 9 22 24 2-18 16 6 24-21-13-21 13 6-24-18-16 24-2Z" fill="#ffd978" />

        {CANDLES.map((c, i) => {
          const top = 368 - c.h;
          return (
            <g key={i} className="candle" role="button" tabIndex="0" aria-label={`Light candle ${i + 1}`}
              onClick={() => light(i)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && light(i)}>
              {lit[i] && <circle cx={c.x} cy={top - 20} r="85" fill="url(#glow)" pointerEvents="none" />}
              <rect x={c.x - 19} y={top - 55} width="38" height={c.h + 55} fill="transparent" />
              <rect x={c.x - 11} y={top} width="22" height={c.h} rx="4" fill="#f3e9d2" />
              <path d={`M${c.x} ${top}v-9`} stroke="#2b1b12" strokeWidth="2.5" />
              {lit[i] && (
                <path className="flame" fill="#ffb02e" stroke="#fff0b3" strokeWidth="3"
                  d={`M${c.x} ${top - 38}c14 18 11 31 0 31s-14-13 0-31Z`} />
              )}
            </g>
          );
        })}
      </svg>

      <footer>
        {done && (
          <>
            <button onClick={share}>Share this wish</button>
            <button className="quiet" onClick={() => setLit([false, false, false])}>Blow out candles</button>
          </>
        )}
      </footer>
    </main>
  );
}
