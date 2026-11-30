import TrainingStudio from "@/components/TrainingStudio";

export default function Home() {
  return (
    <main>
      <a className="skip" href="#planner">Skip to planner</a>
      <header className="site-header" id="top">
        <a className="brand" href="#top" aria-label="Axis Form home">AXIS<span>FORM</span></a>
        <a className="header-link" href="#planner">BUILD YOUR WEEK <span aria-hidden="true">↗</span></a>
        <span className="edition">TRAINING STUDIO / ISSUE 001</span>
      </header>
      <section className="intro">
        <p className="eyebrow">A CLEARER WAY TO GET STRONGER / 01</p>
        <h1>Build a week <em>worth showing up for.</em></h1>
        <div className="intro-bottom"><p>Training should fit the life around it. Shape a balanced split, choose your equipment and make every session yours.</p><a href="#planner" className="intro-cta">Shape my week <span aria-hidden="true">↘</span></a></div>
        <div className="intro-index"><span>01</span><span>PLAN INTENTIONALLY</span><span>SCROLL TO EXPLORE ↓</span></div>
      </section>
      <TrainingStudio />
      <footer><strong>AXIS<span>FORM</span></strong><span>A fictional training studio. Plans and records are illustrative.</span><a href="#top">Back to top ↑</a></footer>
    </main>
  );
}
