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
      <section className="studio-image" aria-label="The training space">
        <div className="studio-image-photo"><img src={`${process.env.NEXT_PUBLIC_ASSET_BASE ?? ""}/images/studio-industrial.jpg`} alt="An empty strength training space with racks and natural light" /></div>
        <div className="studio-image-copy">
          <span className="eyebrow">FORM FOLLOWS INTENTION / 001</span>
          <strong>Make room<br />for the work.</strong>
          <p>A useful training week is one you can repeat. Set the rhythm first, then refine the details.</p>
        </div>
      </section>
      <TrainingStudio />
      <section className="method" aria-labelledby="method-title">
        <div className="method-image"><img src={`${process.env.NEXT_PUBLIC_ASSET_BASE ?? ""}/images/kettlebell.jpg`} alt="Unbranded kettlebell in an empty training space" /></div>
        <div className="method-copy">
          <p className="eyebrow">THE METHOD / 04</p>
          <h2 id="method-title">Progress is built in the ordinary weeks.</h2>
          <p>Axis Form keeps the decisions that matter close: a manageable schedule, a movement mix you can edit, and a clear record of what you did.</p>
          <ol>
            <li><span>01</span><div><strong>Find your frequency.</strong><p>Choose the number of sessions that fits this week.</p></div></li>
            <li><span>02</span><div><strong>Make each session yours.</strong><p>Swap movements without losing the focus of the day.</p></div></li>
            <li><span>03</span><div><strong>Return with context.</strong><p>Keep your plan in this browser and revisit the work.</p></div></li>
          </ol>
          <a href="#planner">Return to the planner ↗</a>
        </div>
      </section>
      <footer><strong>AXIS<span>FORM</span></strong><span>A fictional training studio. Plans and records are illustrative.</span><a href="#top">Back to top ↑</a></footer>
    </main>
  );
}
