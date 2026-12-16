export default function About() {
  return (
    <div className="wrap stack" style={{ paddingTop: 40, maxWidth: 760 }}>
      <span className="eyebrow">About us</span>
      <h1>A heart for paws in General Santos</h1>
      <p>A Heart for Paws Gensan Inc. rescues, treats and rehomes stray dogs and cats. TagPaw-an helps the shelter receive stray reports, dispatch field rescuers, track every rescue and match animals with the right families.</p>
      <div className="grid g3">
        {[['Report', 'Anyone signed in can report a stray with a photo and a map pin.'], ['Rescue', 'Admins verify reports and dispatch field rescuers, who claim the case and update its status.'], ['Adopt', 'A short compatibility test ranks the animals that fit your home, and the shelter reviews every application.']].map(([t, d]) => <div className="card sm" key={t}><h3>{t}</h3><p>{d}</p></div>)}
      </div>
    </div>
  );
}
