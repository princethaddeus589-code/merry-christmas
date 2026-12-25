import { useEffect, useRef, useState } from "react";
import { createScene } from "./scene.js";

// EDIT YOUR WORDS HERE
const NAME = "Prince Thaddeus";
const WISH = "is wishing everyone a Merry Christmas";

export default function App() {
  const host = useRef(null);
  const scene = useRef(null);
  const [knocked, setKnocked] = useState(false);
  const [lit, setLit] = useState([false, false, false]);
  const any = lit.some(Boolean);

  useEffect(() => {
    scene.current = createScene(host.current, setLit);
    return () => scene.current.dispose();
  }, []);

  function knock() {
    setKnocked(true);
    scene.current.knock();
  }

  return (
    <main>
      <div className="canvas" ref={host} />
      {!knocked && <button onClick={knock}>Knock on the door</button>}
      {knocked && !any && <p className="hint">Tap a candle</p>}
      {any && (
        <div className="wish" aria-live="polite">
          <h1 aria-label={NAME}>
            {NAME.split(" ").map((word, w) => (
              <span className="word" key={w}>
                {[...word].map((ch, i) => (
                  <span key={i} style={{ animationDelay: `${(w * 7 + i) * 0.09}s` }}>{ch}</span>
                ))}
              </span>
            ))}
          </h1>
          <p>{WISH}</p>
        </div>
      )}
    </main>
  );
}
