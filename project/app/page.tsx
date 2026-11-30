export default function Home() {
  return (
    <main>
      <a className="skip" href="#planner">Skip to planner</a>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="Axis Form home">AXIS<span>FORM</span></a>
        <span className="edition">TRAINING STUDIO / ISSUE 001</span>
      </header>
      <section className="intro" id="top">
        <p className="eyebrow">A clearer way to get stronger / 01</p>
        <h1>Build a week <em>worth showing up for.</em></h1>
        <p>Training should fit the life around it. Shape a balanced split, choose your equipment and make every session yours.</p>
      </section>
      <section id="planner" aria-label="Training planner"><p>Weekly training planner</p></section>
      <footer>Axis Form is an illustrative training studio. Plans and records are fictional.</footer>
    </main>
  );
}
