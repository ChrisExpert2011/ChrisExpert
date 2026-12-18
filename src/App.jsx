import { useEffect, useState } from 'react';

const socials = [
  { label: 'Instagram', handle: '@m_chris_t', href: 'https://www.instagram.com/m_chris_t/', mark: 'IG' },
  { label: 'YouTube · Music', handle: '@chrisexpertsmusic', href: 'https://www.youtube.com/@chrisexpertsmusic', mark: 'YM' },
  { label: 'YouTube · Tech', handle: '@chrisexpertech', href: 'https://www.youtube.com/@chrisexpertech', mark: 'YT' },
];

const expertise = [
  { number: '01', title: 'Technology', tag: 'Explore / Build', description: 'Exploring modern technology and turning useful ideas into practical digital experiences.', symbol: '⌘' },
  { number: '02', title: 'Cybersecurity', tag: 'Protect / Learn', description: 'Growing security awareness and learning how to make digital systems safer for everyone.', symbol: '⌁' },
  { number: '03', title: 'Software development', tag: 'Design / Create', description: 'Creating useful software through thoughtful design, clean code and continuous learning.', symbol: '⟨/⟩' },
];

const navItems = [
  { label: 'About', href: '#about' },
  { label: 'Focus', href: '#focus' },
  { label: 'Company', href: '#company' },
  { label: 'Music & Faith', href: '#music' },
  { label: 'Connect', href: '#connect' },
];

function Arrow({ diagonal = false }) {
  return <span aria-hidden="true" className="arrow">{diagonal ? '↗' : '↘'}</span>;
}

function Brand() {
  return (
    <a className="brand" href="#home" aria-label="ChrisExpert home">
      <span className="brand-mark">C<span>E</span></span>
      <span className="brand-name">CHRIS<span>EXPERT</span></span>
    </a>
  );
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const [activeSection, setActiveSection] = useState('home');
  const year = new Date().getFullYear();

  useEffect(() => {
    const updateProgress = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? (window.scrollY / max) * 100 : 0);
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, []);

  useEffect(() => {
    const nodes = document.querySelectorAll('[data-reveal]');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14 });
    nodes.forEach((node) => observer.observe(node));

    const sections = ['home', 'about', 'focus', 'company', 'music', 'connect']
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActiveSection(entry.target.id);
      });
    }, { rootMargin: '-35% 0px -55% 0px' });
    sections.forEach((section) => sectionObserver.observe(section));

    return () => {
      observer.disconnect();
      sectionObserver.disconnect();
    };
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <div className="scroll-progress" style={{ transform: `scaleX(${progress / 100})` }} />
      <header className="site-header">
        <Brand />
        <button
          className={`menu-toggle ${menuOpen ? 'is-open' : ''}`}
          type="button"
          aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span /><span />
        </button>
        <nav className={menuOpen ? 'nav is-open' : 'nav'} aria-label="Main navigation">
          {navItems.map((item) => (
            <a
              key={item.href}
              className={activeSection === item.href.slice(1) ? 'active' : ''}
              href={item.href}
              onClick={closeMenu}
            >
              {item.label}
            </a>
          ))}
          <a className="nav-cta" href="#connect" onClick={closeMenu}>Let's connect <Arrow diagonal /></a>
        </nav>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-grid" aria-hidden="true" />
          <div className="hero-copy" data-reveal>
            <p className="eyebrow"><span className="live-dot" /> TECHNOLOGY <i /> SECURITY <i /> SOFTWARE</p>
            <p className="hero-kicker">INDEPENDENT THINKER · DIGITAL CREATOR</p>
            <h1>Ideas into<br /><span className="outline-text">digital</span> impact<span className="lime">.</span></h1>
            <p className="hero-intro">I'm <strong>MUCYO Chris Thecla</strong> — known as ChrisExpert. I explore technology, cybersecurity and software development to help shape a smarter digital future.</p>
            <div className="hero-actions">
              <a className="button button-primary" href="#focus">Explore my focus <Arrow /></a>
              <a className="simple-link" href="#about">Get to know me <Arrow diagonal /></a>
            </div>
          </div>

          <div className="hero-visual" data-reveal aria-label="ChrisExpert animated monogram">
            <div className="visual-glow" />
            <div className="orbit orbit-a" />
            <div className="orbit orbit-b" />
            <div className="orbit orbit-c" />
            <div className="orbit-dot dot-a" />
            <div className="orbit-dot dot-b" />
            <div className="monogram"><span>C</span><span>E</span></div>
            <div className="visual-coordinate coordinate-a">01°57' S<br />30°04' E</div>
            <div className="visual-coordinate coordinate-b">KGL / RW</div>
            <div className="visual-stamp">CHRISEXPERT<br /><span>EST. IN CURIOSITY</span></div>
          </div>

          <div className="hero-meta">
            <span>BASED IN RWANDA</span>
            <span>SCROLL TO EXPLORE <b>↓</b></span>
            <span>01 — 05</span>
          </div>
        </section>

        <section className="section about-section" id="about">
          <div className="section-index" data-reveal><span>01</span> / THE STORY</div>
          <div className="section-content" data-reveal>
            <p className="eyebrow">THE PERSON BEHIND THE BRAND</p>
            <h2>Curious by nature.<br /><span className="muted">Driven by what's next.</span></h2>
            <p className="body-copy">ChrisExpert is the personal brand of MUCYO Chris Thecla. My interests sit at the intersection of technology, digital safety and software creation. I believe learning, sharing knowledge and building practical solutions can make technology more useful for everyone.</p>
            <a className="underlined-link" href="https://expertsteam.giize.com" target="_blank" rel="noreferrer">Discover ExpertsTeam Technologies <Arrow diagonal /></a>
          </div>
          <div className="about-aside" data-reveal>
            <span className="aside-mark">CE<span>.</span></span>
            <p>LEARN<br />BUILD<br />SHARE<span className="lime">.</span></p>
            <span className="aside-caption">A MINDSET IN MOTION</span>
          </div>
        </section>

        <section className="section focus-section" id="focus">
          <div className="section-index" data-reveal><span>02</span> / WHAT I EXPLORE</div>
          <div className="section-content">
            <div className="focus-heading" data-reveal>
              <p className="eyebrow">AREAS OF INTEREST</p>
              <h2>Technology with<br /><span className="muted">a purpose.</span></h2>
            </div>
            <div className="expertise-list">
              {expertise.map((item) => (
                <article className="expertise-card" key={item.number} data-reveal>
                  <span className="card-number">{item.number}</span>
                  <div className="card-main">
                    <span className="card-tag">{item.tag}</span>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </div>
                  <span className="card-symbol" aria-hidden="true">{item.symbol}</span>
                  <Arrow diagonal />
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="company-section" id="company">
          <div className="company-pattern" aria-hidden="true">ET</div>
          <div className="company-topline"><span>03 / THE BIGGER VISION</span><span>COLLABORATION · INNOVATION · IMPACT</span></div>
          <div className="company-content" data-reveal>
            <div>
              <p className="eyebrow">THE TEAM & THE BIGGER VISION</p>
              <h2>Building forward<br />with <span>ExpertsTeam.</span></h2>
            </div>
            <div className="company-side">
              <p>ExpertsTeam Technologies is the company connected to this work. Discover its projects, ideas and direction.</p>
              <a className="button button-dark" href="https://expertsteam.giize.com" target="_blank" rel="noreferrer">Visit ExpertsTeam <Arrow diagonal /></a>
            </div>
          </div>
        </section>

        <section className="section music-section" id="music">
          <div className="section-index" data-reveal><span>04</span> / MUSIC & FAITH</div>
          <div className="section-content" data-reveal>
            <p className="eyebrow">BEYOND THE SCREEN</p>
            <h2>Sound, purpose<br /><span className="muted">and faith.</span></h2>
            <p className="body-copy">I'm a musician, pianist and producer. Alongside technology and software, I create music — playing the piano, producing tracks and turning ideas into sound.</p>
            <p className="body-copy">My life is grounded in faith in Jesus Christ and in God. That faith shapes how I learn, create and connect with people, in music and in every part of the work.</p>
            <a className="underlined-link" href="https://www.youtube.com/@chrisexpertsmusic" target="_blank" rel="noreferrer">Explore ChrisExpert's Music <Arrow diagonal /></a>
          </div>
          <div className="about-aside music-aside" data-reveal>
            <span className="aside-mark">MP<span>.</span></span>
            <p>PLAY<br />PRODUCE<br />BELIEVE<span className="lime">.</span></p>
            <span className="aside-caption">MUSIC WITH PURPOSE</span>
          </div>
        </section>

        <section className="section connect-section" id="connect">
          <div className="section-index" data-reveal><span>05</span> / FIND ME ONLINE</div>
          <div className="section-content">
            <div className="connect-heading" data-reveal>
              <p className="eyebrow">LET'S STAY CONNECTED</p>
              <h2>Follow the<br /><span className="muted">journey.</span></h2>
              <p className="body-copy">Ideas, interests and content around technology and the digital world. Find ChrisExpert on these platforms.</p>
            </div>
            <div className="social-list" data-reveal>
              {socials.map((social) => (
                <a className="social-row" href={social.href} target="_blank" rel="noreferrer" key={social.href}>
                  <span className="social-mark">{social.mark}</span>
                  <span className="social-label">{social.label}</span>
                  <strong>{social.handle}</strong>
                  <Arrow diagonal />
                </a>
              ))}
              <a className="social-row company-social" href="https://expertsteam.giize.com" target="_blank" rel="noreferrer">
                <span className="social-mark">ET</span>
                <span className="social-label">Company</span>
                <strong>ExpertsTeam Technologies</strong>
                <Arrow diagonal />
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <Brand />
        <span>© {year} MUCYO Chris Thecla. Built with purpose.</span>
        <a href="#home">BACK TO TOP ↑</a>
      </footer>
    </>
  );
}