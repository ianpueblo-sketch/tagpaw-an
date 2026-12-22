import { Link } from 'react-router-dom';
import { HeroArt } from '../components/Art';
import Icon from '../components/Icon';

const PURPOSES = [
  ['heart', 'Browse for a companion', 'Explore dogs and cats, view pet profiles, and read adoption and rescue stories.', '/'],
  ['pin', 'Report an animal in need', 'Report a stray or an animal facing abuse or neglect to help bring them to safety.', '/'],
  ['wallet', 'Support the shelter', 'Discover how donations can help care for rescued cats and dogs.', '/'],
  ['users', 'Lend a helping hand', 'Find a way to be a volunteer and take part in caring for animals in need.', '/volunteer'],
];
const STEPS = [
  ['01', 'REPORT', 'Concern citizens report incident.'],
  ['02', 'RESCUE', 'Deploy rescuers to the area of incident.'],
  ['03', 'REHABILITATE', 'Give medical assistance or rehabilitate rescued animal.'],
  ['04', 'ADOPT', 'Find rescued dog or cat a forever home.'],
];

export default function About() {
  return (
    <div className="wrap stack" style={{ paddingTop: 24, gap: 48, paddingBottom: 48 }}>
      <div className="hero">
        <div className="copy">
          <span className="eyebrow">About us</span>
          <h1>A little heart.<br /><span>A place to belong.</span></h1>
          <p>Get to know TagPaw-an and A Heart for Paws Gensan — connecting a caring community with cats and dogs in need of a forever home.</p>
        </div>
        <div className="art">
          <span className="badge">Every pet deserves a place to belong.</span>
          <HeroArt />
        </div>
      </div>

      <section className="stack">
        <div><span className="eyebrow">The webapp</span><h2>About TagPaw-an</h2></div>
        <p style={{ maxWidth: 720 }}>TagPaw-an brings pet-adoption browsing, rescue reporting, shelter support, and volunteering together in one webapp — making it easier to find a companion or lend a hand.</p>
        <div className="grid g4">
          {PURPOSES.map(([icon, t, d, to]) => (
            <Link key={t} to={to} className="card sm" style={{ color: 'inherit' }}>
              <span className="pill" style={{ width: 'fit-content', padding: 10 }}><Icon name={icon} size={18} /></span>
              <h3>{t}</h3><p className="small">{d}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="stack">
        <div><span className="eyebrow">The rescue group</span><h2>About AHFPG</h2><p className="small" style={{ marginTop: 4 }}>A Heart for Paws Gensan</p></div>
        <p style={{ maxWidth: 820 }}>A Heart for Paws is a small rescue group founded in June 2018 at General Santos City to rescue abused and abandoned cats and dogs and bring them to their forever home. It was first consisted of 3 volunteers and 2 officers but has now grown into a community of dog and cat volunteers who are willing to lend a hand to the animals in need.</p>
        <div className="grid g2">
          <div className="card tint"><h3>Our Mission</h3><p>A Heart for Paws Gensan is founded to rescue abused and neglected dogs and cats and to educate the community about pet welfare and responsible pet parenthood.</p></div>
          <div className="card tint"><h3>Our Vision</h3><p>We strive for a community that values responsible pet parenthood and a city where every abused, neglected and homeless dogs and cats has a safe and loving forever home.</p></div>
        </div>
      </section>

      <section className="stack">
        <div><span className="eyebrow">From rescue to home</span><h2>How AHFPG Do It</h2></div>
        <div className="grid g4">
          {STEPS.map(([n, t, d]) => (
            <div className="card sm" key={n}>
              <span className="eyebrow" style={{ fontSize: 22, letterSpacing: 0 }}>{n}</span>
              <h3>{t}</h3><p className="small">{d}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
