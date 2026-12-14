"use client";

import { Icon } from "@/components/icons";

export function LandingPage({ onSignIn, configured }: { onSignIn: () => void; configured: boolean }) {
  return <main className="landing-shell">
    <header className="landing-header"><a className="brand" href="#top"><span className="brand-icon"><Icon name="brain" size={25} /></span><span>Recall</span></a><span className="landing-caption">A calmer way to remember</span></header>
    <section className="landing-hero">
      <span className="landing-kicker"><Icon name="spark" size={15} /> LEARN IT ONCE. REMEMBER IT LONGER.</span>
      <h1>Make what you learn<br /><em>stay with you.</em></h1>
      <p>Bring your topics, notes, and daily practice into one simple rhythm. Recall helps you revisit the right things at the right time.</p>
      <button className="primary-dark landing-cta" onClick={onSignIn} disabled={!configured}><span className="google-mark">G</span> Continue with Google <Icon name="arrow" size={19} /></button>
      {!configured && <p className="landing-config-note">Google sign-in needs Supabase credentials in the app environment.</p>}
      <div className="landing-benefits"><span><Icon name="calendar" size={17} /> Spaced reviews</span><span><Icon name="book" size={17} /> Flashcards</span><span><Icon name="flame" size={17} /> Daily momentum</span></div>
    </section>
    <section className="landing-preview" aria-label="Recall dashboard preview"><div className="preview-bar"><span /><span /><span /></div><div className="preview-title">Today&apos;s revision <span>3 pending</span></div><div className="preview-line"><b>Binary Search</b><small>DSA · due today</small></div><div className="preview-line"><b>React useMemo</b><small>React · due today</small></div><div className="preview-progress"><span /></div><p>Small reviews. Stronger memory.</p></section>
    <footer className="landing-footer">Thoughtful practice for curious minds.</footer>
  </main>;
}
