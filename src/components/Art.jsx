import coupleBase from '../assets/art/couple-base.webp';
import coupleTail from '../assets/art/couple-tail.webp';
import coupleHand from '../assets/art/couple-hand.webp';
import dogBase from '../assets/art/dog-base.webp';
import dogHead from '../assets/art/dog-head.webp';
import dogLeg from '../assets/art/dog-leg.webp';
import dogTail from '../assets/art/dog-tail.webp';
import catBase from '../assets/art/cat-base.webp';
import catTail from '../assets/art/cat-tail.webp';
import catBall from '../assets/art/cat-ball.webp';
import catThread from '../assets/art/cat-thread.webp';

// Every layer is positioned in percentages of the artwork, so the pictures scale with their container.
// x, y, w, h = where the layer sits; px, py = the point it rotates around (all in artwork pixels).
const place = (m, W, H) => ({
  left: `${(m.x / W) * 100}%`, top: `${(m.y / H) * 100}%`,
  width: `${(m.w / W) * 100}%`, height: `${(m.h / H) * 100}%`,
  transformOrigin: `${(m.px / m.w) * 100}% ${(m.py / m.h) * 100}%`,
});

const COUPLE = { w: 759, h: 575, tail: { x: 675, y: 434, w: 74, h: 111, px: 15, py: 86 }, hand: { x: 150, y: 307, w: 60, h: 31, px: 60, py: 4 } };
const DOG = {
  w: 709, h: 584,
  tail: { x: 546, y: 90, w: 159, h: 198, px: 28, py: 160 },
  leg: { x: 64, y: 360, w: 127, h: 147, px: 110, py: 44 },
  head: { x: 4, y: 4, w: 415, h: 339, px: 258, py: 265 },
};
const CAT = {
  w: 724, h: 446,
  tail: { x: 554, y: 4, w: 166, h: 197, px: 38, py: 164 },
  ball: { x: 4, y: 292, w: 146, h: 145, px: 73, py: 73 },
  thread: { x: 122, y: 377, w: 287, h: 65, px: 10, py: 37 },
};

const Layer = ({ src, m, W, H, className }) => <img className={className} src={src} alt="" draggable="false" style={place(m, W, H)} />;

// The couple on the picnic blanket: she pets the cat, the dog wags its tail.
export function HeroArt({ className = '' }) {
  const { w, h } = COUPLE;
  return (
    <div className={`artbox couple ${className}`} style={{ aspectRatio: `${w} / ${h}` }} role="img" aria-label="A couple sitting with their cat and dog">
      <img className="base" src={coupleBase} alt="" draggable="false" />
      <Layer className="couple-tail" src={coupleTail} m={COUPLE.tail} W={w} H={h} />
      <Layer className="couple-hand" src={coupleHand} m={COUPLE.hand} W={w} H={h} />
    </div>
  );
}

// Loading screen for people who want a dog.
export function DogLoader() {
  const { w, h } = DOG;
  return (
    <div className="artbox dogwalk" style={{ aspectRatio: `${w} / ${h}` }} role="img" aria-label="A dog walking proudly with a bone in its mouth">
      <span className="shadow" />
      <div className="bobber">
        <img className="base" src={dogBase} alt="" draggable="false" />
        <Layer className="dog-tail" src={dogTail} m={DOG.tail} W={w} H={h} />
        <Layer className="dog-leg" src={dogLeg} m={DOG.leg} W={w} H={h} />
        <Layer className="dog-head" src={dogHead} m={DOG.head} W={w} H={h} />
      </div>
    </div>
  );
}

// Loading screen for people who want a cat.
export function CatLoader() {
  const { w, h } = CAT;
  const ball = place(CAT.ball, w, h);
  return (
    <div className="artbox catchase" style={{ aspectRatio: `${w} / ${h}` }} role="img" aria-label="A cat chasing a ball of yarn">
      <div className="catgroup">
        <img className="base" src={catBase} alt="" draggable="false" />
        <Layer className="cat-tail" src={catTail} m={CAT.tail} W={w} H={h} />
      </div>
      <Layer className="cat-thread" src={catThread} m={CAT.thread} W={w} H={h} />
      <span className="ballwrap" style={{ left: ball.left, top: ball.top, width: ball.width, height: ball.height }}>
        <img className="cat-ball" src={catBall} alt="" draggable="false" />
      </span>
      <i className="spd c1" /><i className="spd c2" /><i className="spd c3" />
      <i className="puff p1" /><i className="puff p2" />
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
