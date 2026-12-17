import { useEffect, useRef, useState } from 'react';
import coupleAnim from '../assets/art/couple.webp';
import coupleStill from '../assets/art/couple-still.webp';
import dogAnim from '../assets/art/dog.webp';
import dogStill from '../assets/art/dog-still.webp';
import catAnim from '../assets/art/cat.webp';
import catStill from '../assets/art/cat-still.webp';

// The people and pets are animated pictures made from frame-by-frame drawings. The still frame shows instantly while the animation downloads,
// and it is the only thing shown to people who have "reduce motion" turned on.
function Motion({ anim, still }) {
  const [ready, setReady] = useState(false);
  const img = useRef(null);
  useEffect(() => { if (img.current?.complete) setReady(true); }, []);
  return (
    <>
      {!ready && <img className="base" src={still} alt="" draggable="false" />}
      <picture>
        <source media="(prefers-reduced-motion: reduce)" srcSet={still} />
        <img ref={img} className="base" src={anim} alt="" draggable="false" onLoad={() => setReady(true)} />
      </picture>
    </>
  );
}

export const preloadLoaders = () => [catAnim, dogAnim].forEach((src) => { const i = new Image(); i.src = src; });

// The couple on the picnic blanket: she pets the cat, the dog wags its tail and nods.
export function HeroArt({ className = '' }) {
  return (
    <div className={`artbox couple ${className}`} style={{ aspectRatio: '1100 / 735' }} role="img" aria-label="A couple sitting with their cat and dog">
      <Motion anim={coupleAnim} still={coupleStill} />
    </div>
  );
}

// Loading screen for people who want a dog.
export function DogLoader() {
  return (
    <div className="artbox dogwalk" style={{ aspectRatio: '416 / 329' }} role="img" aria-label="A dog walking proudly with a bone in its mouth">
      <span className="shadow" />
      <Motion anim={dogAnim} still={dogStill} />
    </div>
  );
}

// Loading screen for people who want a cat.
export function CatLoader() {
  return (
    <div className="artbox catchase" style={{ aspectRatio: '417 / 262' }} role="img" aria-label="A cat chasing a ball of yarn">
      <Motion anim={catAnim} still={catStill} />
    </div>
  );
}

// Full loading card shown right after the quiz is submitted.
export function QuizLoader({ species }) {
  const cat = species === 'Cat';
  return (
    <div className="loadscreen" role="status" aria-live="polite">
      <div className="loadcard">
        <div className="loadart">{cat ? <CatLoader /> : <DogLoader />}</div>
        <h2>{cat ? 'Chasing down your purrfect match' : 'Fetching your best matches'}</h2>
        <p>Comparing your answers with the {cat ? 'cats' : 'dogs'} ready for adoption.</p>
        <div className="loadbar"><i /></div>
      </div>
    </div>
  );
}
