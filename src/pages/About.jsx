import { useT } from '../i18n';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import ReportModal from '../components/ReportModal';
import DonateModal from '../components/DonateModal';
import petsUrl from '../assets/about-pets.webp';

// Same layout, photo, icons and words as the About Us frame in Figma.
const PURPOSES = [
  ['figpaw', 'Browse for a companion', 'Explore dogs and cats, view pet profiles, and read adoption and rescue stories.', '/'],
  ['pin', 'Report an animal in need', 'Report a stray or an animal facing abuse or neglect to help bring them to safety.', 'report'],
  ['handshake', 'Support the shelter', 'Discover how donations can help care for rescued cats and dogs.', 'donate'],
  ['handheart', 'Lend a helping hand', 'Find a way to be a volunteer and take part in caring for animals in need.', '/volunteer'],
];
const STEPS = [
  ['REPORT', 'Concern citizens report incident.', 'warnmsg'],
  ['RESCUE', 'Deploy rescuers to the area of incident.', 'handshake'],
  ['REHABILITATE', 'Give medical assistance or rehabilitate rescued animal.', 'cross'],
  ['ADOPT', 'Find rescued dog or cat a forever home.', 'house'],
];

export default function About() {
  const tr = useT();
  const [modal, setModal] = useState(null);
  return (
    <div className="about">
      <section className="ab1"><div className="abw">
        <div className="abbanner">
          <div className="abcopy"><span className="eyebrow">{tr('About us')}</span><h1>{tr('A little heart.')}<br />{tr('A place to belong.')}</h1><p>{tr('Get to know TagPaw-an and A Heart for Paws Gensan — connecting a caring community with cats and dogs in need of a forever home.')}</p></div>
          <div className="abphoto"><img src={petsUrl} alt="A cream kitten sitting beside a smiling brown dog" /><span>{tr('Every pet deserves a place to belong.')}</span></div>
        </div>
      </div></section>

      <section className="ab2"><div className="abw">
        <div className="abintro"><div><span className="eyebrow">{tr('The webapp')}</span><h2>{tr('About TagPaw-an')}</h2></div><p>{tr('TagPaw-an brings pet-adoption browsing, rescue reporting, shelter support, and volunteering together in one webapp — making it easier to find a companion or lend a hand.')}</p></div>
        <div className="abcards">{PURPOSES.map(([icon, t, d, to]) => {
          const inner = <><span className="absym"><Icon name={icon} size={24} /></span><span><b>{tr(t)}</b><small>{tr(d)}</small></span></>;
          return to.startsWith('/') ? <Link key={t} to={to} className="abcard">{inner}</Link> : <button key={t} className="abcard" onClick={() => setModal(to)}>{inner}</button>;
        })}</div>
      </div></section>

      <section className="ab3"><div className="abw">
        <div className="abintro"><div><span className="eyebrow">{tr('The rescue group')}</span><h2>{tr('About AHFPG')}</h2><strong>A Heart for Paws Gensan</strong></div><p>{tr('A Heart for Paws is a small rescue group founded in June 2018 at General Santos City to rescue abused and abandoned cats and dogs and bring them to their forever home. It was first consisted of 3 volunteers and 2 officers but has now grown into a community of dog and cat volunteers who are willing to lend a hand to the animals in need.')}</p></div>
        <div className="abstate">
          <div><h3><span><Icon name="heart" size={24} /></span>{tr('Our Mission')}</h3><p>{tr('A Heart for Paws Gensan is founded to rescue abused and neglected dogs and cats and to educate the community about pet welfare and responsible pet parenthood.')}</p></div>
          <div><h3><span><Icon name="house" size={24} /></span>{tr('Our Vision')}</h3><p>{tr('We strive for a community that values responsible pet parenthood and a city where every abused, neglected and homeless dogs and cats has a safe and loving forever home.')}</p></div>
        </div>
      </div></section>

      <section className="ab4"><div className="abw">
        <div><span className="eyebrow">{tr('From rescue to home')}</span><h2>{tr('How AHFPG Do It')}</h2></div>
        <ol className="abcards">{STEPS.map(([t, d, icon]) => <li className="abcard step" key={t}><span className="abnum"><span><Icon name={icon} size={22} /></span><Icon name="arrow" size={20} /></span><span><b>{tr(t)}</b><small>{tr(d)}</small></span></li>)}</ol>
      </div></section>
      {modal === 'report' && <ReportModal onClose={() => setModal(null)} />}
      {modal === 'donate' && <DonateModal onClose={() => setModal(null)} />}
    </div>
  );
}
