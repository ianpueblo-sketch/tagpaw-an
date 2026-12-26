import { useT } from '../i18n';
import { useEffect, useRef, useState } from 'react';
import coupleAnim from '../assets/art/couple.webp';
import coupleStill from '../assets/art/couple-still.webp';
import dogAnim from '../assets/art/dog.webp';
import dogStill from '../assets/art/dog-still.webp';
import catAnim from '../assets/art/cat.webp';
import catStill from '../assets/art/cat-still.webp';
import greetDog from '../assets/art/greet-dog.webp';
import greetDogStill from '../assets/art/greet-dog-still.webp';
import greetCat from '../assets/art/greet-cat.webp';
import greetCatStill from '../assets/art/greet-cat-still.webp';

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
    <div className={`artbox couple ${className}`} style={{ aspectRatio: '1100 / 755' }} role="img" aria-label="A couple sitting with their cat and dog">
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
  const tr = useT();
  const cat = species === 'Cat';
  return (
    <div className="loadscreen" role="status" aria-live="polite">
      <div className="loadcard">
        <div className="loadart">{cat ? <CatLoader /> : <DogLoader />}</div>
        <h2>{tr(cat ? 'Chasing down your purrfect match' : 'Fetching your best matches')}</h2>
        <p>{tr(cat ? 'Comparing your answers with the cats ready for adoption.' : 'Comparing your answers with the dogs ready for adoption.')}</p>
        <div className="loadbar"><i /></div>
      </div>
    </div>
  );
}

// One small pet beside a greeting, picked at random each time the page opens: the dog wags its tail, or the cat does a butt-wiggle pounce.
const GREET = [
  { anim: greetDog, still: greetDogStill, ratio: '283 / 300', label: 'A golden retriever wagging its tail' },
  { anim: greetCat, still: greetCatStill, ratio: '421 / 300', flip: true, label: 'A cat doing a butt-wiggle pounce' },
];
export function GreetPet() {
  const [pet] = useState(() => GREET[Math.floor(Math.random() * GREET.length)]);
  return (
    <div className={`artbox greetpet${pet.flip ? ' flip' : ''}`} style={{ aspectRatio: pet.ratio }} role="img" aria-label={pet.label}>
      <Motion anim={pet.anim} still={pet.still} />
    </div>
  );
}
