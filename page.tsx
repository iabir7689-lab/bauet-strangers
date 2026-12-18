import Link from "next/link";

const features = [
  ["🎭", "Anonymous by default", "Your real identity stays private in conversations."],
  ["⚡", "Random campus match", "Meet another verified BAUET student in seconds."],
  ["🎓", "Department & batch", "Find people across departments and batches."],
  ["💬", "Interest-based chat", "Start with something you both enjoy."],
];

export default function Home() {
  return <main className="shell">
    <nav className="nav"><div className="brand"><span className="brandMark">B</span> BAUET <b>STRANGERS</b></div><span className="navTag">CAMPUS CONNECTIONS</span><Link className="navLink" href="/register">Join now</Link></nav>
    <section className="hero">
      <div className="eyebrow"><span className="pulse"/> EXCLUSIVELY FOR THE BAUET COMMUNITY</div>
      <h1>Meet someone new.<br/><em>Stay anonymous.</em></h1>
      <p className="lead">A place to have real conversations with fellow BAUET students — without sharing your identity upfront.</p>
      <div className="actions"><Link className="primary" href="/register">Get started <span>→</span></Link><a className="secondary" href="#how">How it works</a></div>
      <div className="trust"><span>✦</span> University verification required <i/> Private by design</div>
      <div className="orb orb1"/><div className="orb orb2"/>
    </section>
    <section className="features" id="how"><div className="sectionIntro"><span className="eyebrow">MADE FOR CAMPUS LIFE</span><h2>Your campus.<br/><em>A whole new connection.</em></h2></div>
      <div className="featureGrid">{features.map(([icon,title,desc])=><article className="feature" key={title}><div className="featureIcon">{icon}</div><h3>{title}</h3><p>{desc}</p></article>)}</div>
    </section>
    <footer><div className="brand"><span className="brandMark">B</span> BAUET <b>STRANGERS</b></div><span>Built for better campus conversations.</span><small><a href="/chat">Chat preview</a> · <a href="/admin">Admin preview</a> · Community guidelines apply.</small></footer>
  </main>;
}