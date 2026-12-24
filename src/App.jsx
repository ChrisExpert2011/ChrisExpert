import { useEffect, useState } from 'react';

const WHATSAPP_URL = 'https://wa.me/250724736905';
const COMPANY_URL = 'https://expertsteam.us.ci/';

const socialIcons = {
  github: 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
  linkedin: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
  instagram: 'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z',
  youtube: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
  whatsapp: 'M20.52 3.48A11.94 11.94 0 0 0 12.02 0C5.4 0 .02 5.37.02 11.98c0 2.11.55 4.17 1.6 5.99L0 24l6.17-1.62a11.95 11.95 0 0 0 5.83 1.49h.01c6.61 0 11.99-5.38 11.99-12 0-3.2-1.25-6.21-3.48-8.39ZM12.01 21.85h-.01a9.9 9.9 0 0 1-5.05-1.38l-.36-.22-3.66.96.98-3.57-.24-.37a9.86 9.86 0 0 1-1.52-5.29c0-5.46 4.45-9.91 9.92-9.91 2.65 0 5.14 1.03 7.01 2.91a9.84 9.84 0 0 1 2.9 7.01c0 5.47-4.45 9.86-9.97 9.86Zm5.44-7.4c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.49 0 1.47 1.07 2.89 1.22 3.09.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z',
};

const socials = [
  { label: 'GitHub', handle: '@ChrisExpert2011', href: 'https://github.com/ChrisExpert2011', icon: 'github' },
  { label: 'LinkedIn', handle: 'chrisexpert', href: 'https://www.linkedin.com/in/chrisexpert/', icon: 'linkedin' },
  { label: 'Instagram', handle: '@m_chris_t', href: 'https://www.instagram.com/m_chris_t/', icon: 'instagram' },
  { label: 'YouTube · Music', handle: '@chrisexpertmusic', href: 'https://www.youtube.com/@chrisexpertmusic', icon: 'youtube' },
  { label: 'YouTube · Dev', handle: '@chrisexpertdev', href: 'https://www.youtube.com/@chrisexpertdev', icon: 'youtube' },
  { label: 'WhatsApp', handle: '+250 724 736 905', href: WHATSAPP_URL, icon: 'whatsapp' },
  { label: 'Company', handle: 'ExpertsTeam Technologies', href: COMPANY_URL, icon: 'expertsteam' },
];

const expertise = [
  { number: '01', title: 'Software development', tag: 'Design / Build / Ship', description: 'Creating useful software through thoughtful design, clean code and continuous learning — from idea to a working product people can actually use.', symbol: '⟨/⟩' },
  { number: '02', title: 'Cybersecurity', tag: 'Protect / Learn', description: 'Growing security awareness and learning how to make digital systems safer, more resilient and trustworthy for everyone.', symbol: '⌁' },
  { number: '03', title: 'Technology & innovation', tag: 'Explore / Create', description: 'Exploring modern technology and turning useful ideas into practical digital experiences that make a real difference.', symbol: '⌘' },
];

const projects = [
  {
    name: 'ChrisExpert Portfolio',
    type: 'Personal brand',
    description: 'This personal website — a React single-page experience crafted to tell my story, share my craft and connect with people.',
    stack: ['React', 'Vite', 'CSS'],
    href: 'https://github.com/ChrisExpert2011/ChrisExpert',
    cta: 'View repository',
  },
  {
    name: 'ExpertsTeam Technologies',
    type: 'Company',
    description: 'The company behind the bigger vision — building digital products, ideas and solutions with purpose and collaboration.',
    stack: ['Innovation', 'Products'],
    href: COMPANY_URL,
    cta: 'Visit company',
  },
];

const toolkit = ['JavaScript', 'TypeScript', 'React', 'HTML & CSS', 'Git & GitHub', 'Linux', 'Cyber awareness', 'Problem solving'];

const talents = [
  { icon: '♪', name: 'Pianist', note: 'Keys, melody and feeling.' },
  { icon: '◉', name: 'Musician & Producer', note: 'Turning ideas into sound.' },
  { icon: '✎', name: 'Drawing & Art', note: 'Sketching imagination on paper.' },
  { icon: '⌬', name: 'Programmer', note: 'Building with logic and craft.' },
  { icon: '⛨', name: 'Cybersecurity', note: 'Protecting the digital world.' },
  { icon: '✦', name: 'Faith in God', note: 'Grounded in Jesus Christ.' },
];

const marquee = ['PIANIST', 'MUSICIAN', 'PRODUCER', 'ARTIST', 'DRAWING', 'PROGRAMMER', 'CYBER EXPERT', 'FOUNDER', 'CREATOR'];

const navItems = [
  { label: 'About', href: '#about' },
  { label: 'Focus', href: '#focus' },
  { label: 'Work', href: '#work' },
  { label: 'Art & Soul', href: '#art' },
  { label: 'Company', href: '#company' },
  { label: 'Connect', href: '#connect' },
];

function Arrow({ diagonal = false }) {
  return <span aria-hidden="true" className="arrow">{diagonal ? '↗' : '↘'}</span>;
}

const socialIconColors = {
  github: '#f2f5f7',
  linkedin: '#0a66c2',
  youtube: '#ff0000',
  whatsapp: '#25d366',
};

function SocialIcon({ name, size = 17 }) {
  if (name === 'expertsteam') {
    return <img className="social-logo-img" src="/expertsteam-logo.svg" alt="" aria-hidden="true" />;
  }
  if (name === 'instagram') {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
        <defs>
          <linearGradient id="instagram-gradient" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#feda75" />
            <stop offset=".25" stopColor="#fa7e1e" />
            <stop offset=".5" stopColor="#d62976" />
            <stop offset=".75" stopColor="#962fbf" />
            <stop offset="1" stopColor="#4f5bd5" />
          </linearGradient>
        </defs>
        <path d={socialIcons.instagram} fill="url(#instagram-gradient)" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d={socialIcons[name]} fill={socialIconColors[name]} />
    </svg>
  );
}

function Brand() {
  return (
    <a className="brand" href="#home" aria-label="ChrisExpert home">
      <span className="brand-emblem" aria-hidden="true">
        <svg viewBox="0 0 64 64" fill="none">
          <circle cx="32" cy="32" r="25" stroke="#b8f36b" strokeOpacity=".22" strokeWidth="1" strokeDasharray="2 5" />
          <path d="M44 44A17 17 0 1 1 44 20" stroke="#f2f5f7" strokeWidth="8.5" strokeLinecap="butt" />
          <circle cx="47" cy="18.5" r="3.4" fill="#b8f36b" />
        </svg>
      </span>
      <span className="brand-divider" aria-hidden="true" />
      <span className="brand-lockup">
        <span className="brand-name">CHRIS<span>EXPERT</span></span>
      </span>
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
    const sections = ['home', 'about', 'focus', 'work', 'art', 'company', 'connect']
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActiveSection(entry.target.id);
      });
    }, { rootMargin: '-35% 0px -55% 0px' });
    sections.forEach((section) => sectionObserver.observe(section));

    return () => sectionObserver.disconnect();
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <div className="noise" aria-hidden="true" />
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
              className={`nav-tab ${activeSection === item.href.slice(1) ? 'active' : ''}`}
              href={item.href}
              onClick={closeMenu}
            >
              <span className="nav-tab-dot" aria-hidden="true" />
              {item.label}
            </a>
          ))}
          <a className="nav-cta" href={WHATSAPP_URL} target="_blank" rel="noreferrer" onClick={closeMenu}>
            Let&apos;s talk <Arrow diagonal />
          </a>
        </nav>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-grid" aria-hidden="true" />
          <div className="hero-glow hero-glow-a" aria-hidden="true" />
          <div className="hero-glow hero-glow-b" aria-hidden="true" />
          <div className="hero-copy">
            <p className="eyebrow"><span className="live-dot" /> SOFTWARE <i /> SECURITY <i /> ART <i /> SOUND</p>
            <p className="hero-kicker">DEVELOPER · CYBER EXPERT · PIANIST · CREATOR</p>
            <h1>
              <span className="hero-line">Ideas into</span>
              <span className="hero-line"><span className="outline-text">digital</span> <span className="hero-serif">impact</span><span className="lime">.</span></span>
            </h1>
            <p className="hero-intro">I&apos;m <strong>MUCYO Chris Thecla</strong> — known as ChrisExpert. A multi-talented creator from Kigali, Rwanda: I build software, explore cybersecurity, make music, draw, and lead the vision behind ExpertsTeam.</p>
            <div className="hero-actions">
              <a className="button button-primary" href="#work">See my work <Arrow /></a>
              <a className="button button-ghost" href={WHATSAPP_URL} target="_blank" rel="noreferrer">WhatsApp me <Arrow diagonal /></a>
            </div>
            <div className="hero-signature">
              <span className="signature-line" aria-hidden="true" />
              <span className="signature-text">M.Chris.T</span>
            </div>
          </div>

          <div className="hero-visual" aria-label="ChrisExpert C monogram">
            <div className="visual-glow" />
            <div className="orbit orbit-a" />
            <div className="orbit orbit-b" />
            <div className="orbit orbit-c" />
            <div className="orbit-dot dot-a" />
            <div className="orbit-dot dot-b" />
            <div className="hero-emblem">
              <span className="hero-c">C<i className="hero-c-dot" aria-hidden="true" /></span>
              <span className="hero-emblem-side">
                <span className="hero-emblem-rule" aria-hidden="true" />
                <span className="hero-emblem-word">CHRIS<b>EXPERT</b></span>
                <span className="hero-emblem-meta">M.CHRIS.T · KGL</span>
              </span>
            </div>
            <div className="visual-coordinate coordinate-a">01°57&apos; S<br />30°04&apos; E</div>
            <div className="visual-coordinate coordinate-b">KGL / RW</div>
            <div className="visual-stamp">CHRISEXPERT<br /><span>EST. IN CURIOSITY</span></div>
          </div>

          <div className="hero-meta">
            <span>BASED IN KIGALI, RWANDA</span>
            <span>SCROLL TO EXPLORE <b>↓</b></span>
            <span>01 — 06</span>
          </div>
        </section>

        <div className="marquee" aria-label="Talents">
          <div className="marquee-track">
            {[...marquee, ...marquee].map((item, index) => (
              <span className="marquee-item" key={`${item}-${index}`}>
                <span className="marquee-star" aria-hidden="true">✦</span>
                {item}
              </span>
            ))}
          </div>
        </div>

        <section className="section about-section" id="about">
          <div className="section-index"><span>01</span> / THE STORY</div>
          <div className="section-content">
            <p className="eyebrow">THE PERSON BEHIND THE BRAND</p>
            <h2>Curious by nature.<br /><span className="muted">Built for <span className="hero-serif">more.</span></span></h2>
            <p className="body-copy">ChrisExpert is the personal brand of <strong>MUCYO Chris Thecla</strong> (M.Chris.T). I&apos;m a software developer and cyber expert with a passion for building things that matter. My interests sit at the intersection of technology, digital safety and software creation — and I believe learning, sharing knowledge and building practical solutions can make technology more useful for everyone.</p>
            <p className="body-copy about-second">As the founder of <strong>ExpertsTeam Technologies</strong>, I&apos;m working toward a bigger vision: creating digital products and ideas that move people and communities forward.</p>
            <div className="about-actions">
              <a className="underlined-link" href="https://github.com/ChrisExpert2011" target="_blank" rel="noreferrer">See my code on GitHub <Arrow diagonal /></a>
              <a className="underlined-link" href={WHATSAPP_URL} target="_blank" rel="noreferrer">Chat on WhatsApp <Arrow diagonal /></a>
            </div>
          </div>
          <div className="about-aside">
            <span className="aside-mark">C<span>.</span></span>
            <p>LEARN<br />BUILD<br />SHARE<span className="lime">.</span></p>
            <span className="aside-caption">A MINDSET IN MOTION</span>
          </div>
        </section>

        <section className="section focus-section" id="focus">
          <div className="section-index"><span>02</span> / WHAT I DO</div>
          <div className="section-content">
            <div className="focus-heading">
              <p className="eyebrow">AREAS OF FOCUS</p>
              <h2>Technology with<br /><span className="muted">a purpose.</span></h2>
            </div>
            <div className="expertise-list">
              {expertise.map((item) => (
                <article className="expertise-card" key={item.number}>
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
            <div className="toolkit">
              <p className="eyebrow toolkit-label">TOOLKIT &amp; SKILLS</p>
              <div className="toolkit-pills">
                {toolkit.map((item) => (
                  <span className="pill" key={item}>{item}</span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="section work-section" id="work">
          <div className="section-index"><span>03</span> / SELECTED WORK</div>
          <div className="section-content">
            <div className="work-heading">
              <p className="eyebrow">PROJECTS &amp; BUILDS</p>
              <h2>Things I&apos;ve<br /><span className="muted">been building.</span></h2>
              <p className="body-copy">A growing collection of projects, experiments and the brand I&apos;m building. Every project is a step forward in learning, craft and impact.</p>
            </div>
            <div className="projects-grid">
              {projects.map((project) => (
                <a className="project-card" href={project.href} target="_blank" rel="noreferrer" key={project.name}>
                  <div className="project-top">
                    <span className="project-type">{project.type}</span>
                    <span className="project-arrow" aria-hidden="true">↗</span>
                  </div>
                  <h3>{project.name}</h3>
                  <p>{project.description}</p>
                  <div className="project-stack">
                    {project.stack.map((tag) => <span key={tag}>{tag}</span>)}
                  </div>
                  <span className="project-cta">{project.cta} <Arrow diagonal /></span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section className="section art-section" id="art">
          <div className="section-index"><span>04</span> / ART &amp; SOUL</div>
          <div className="section-content">
            <div className="art-heading">
              <p className="eyebrow">BEYOND THE CODE</p>
              <h2>More than one<br /><span className="muted">kind of <span className="hero-serif">creative.</span></span></h2>
              <p className="body-copy">I&apos;m multi-talented by nature. The same curiosity that drives my code also lives in music, art and faith — different forms, one creative spirit.</p>
            </div>
            <div className="talent-grid">
              {talents.map((talent, index) => (
                <div className="talent-card" key={talent.name}>
                  <span className="talent-index">0{index + 1}</span>
                  <span className="talent-icon" aria-hidden="true">{talent.icon}</span>
                  <h3>{talent.name}</h3>
                  <p>{talent.note}</p>
                </div>
              ))}
            </div>
            <div className="art-cta-row">
              <div className="art-links">
                <a className="underlined-link" href="https://www.youtube.com/@chrisexpertmusic" target="_blank" rel="noreferrer">YouTube · Music <Arrow diagonal /></a>
                <a className="underlined-link" href="https://www.youtube.com/@chrisexpertdev" target="_blank" rel="noreferrer">YouTube · Dev <Arrow diagonal /></a>
              </div>
              <p className="art-faith-note"><span className="lime">✦</span> My life is grounded in faith in Jesus Christ and in God — it shapes how I learn, create and connect with people.</p>
            </div>
          </div>
        </section>

        <section className="company-section" id="company">
          <div className="company-pattern" aria-hidden="true">ET</div>
          <div className="company-topline"><span>05 / THE BIGGER VISION</span><span>COLLABORATION · INNOVATION · IMPACT</span></div>
          <div className="company-content">
            <div>
              <p className="eyebrow">THE TEAM & THE BIGGER VISION</p>
              <h2>Building forward<br />with <span>ExpertsTeam.</span></h2>
            </div>
            <div className="company-side">
              <p>ExpertsTeam Technologies is the company I founded — a home for digital products, ideas and solutions built with purpose. Discover its projects, direction and the vision behind it.</p>
              <a className="button button-dark" href={COMPANY_URL} target="_blank" rel="noreferrer">Visit ExpertsTeam <Arrow diagonal /></a>
            </div>
          </div>
        </section>

        <section className="section connect-section" id="connect">
          <div className="section-index"><span>06</span> / FIND ME ONLINE</div>
          <div className="section-content">
            <div className="connect-heading">
              <p className="eyebrow">LET&apos;S STAY CONNECTED</p>
              <h2>Let&apos;s make<br /><span className="muted">something <span className="hero-serif">real.</span></span></h2>
              <p className="body-copy">Ideas, projects and content around technology, software and the digital world. Reach out on any platform — or send me a message on WhatsApp.</p>
              <a className="button button-primary connect-wa" href={WHATSAPP_URL} target="_blank" rel="noreferrer">Message on WhatsApp <Arrow diagonal /></a>
            </div>
            <div className="social-list">
              {socials.map((social) => (
                <a className="social-row" href={social.href} target="_blank" rel="noreferrer" key={social.href} aria-label={`${social.label} — ${social.handle}`}>
                  <span className="social-mark"><SocialIcon name={social.icon} /></span>
                  <span className="social-label">{social.label}</span>
                  <strong>{social.handle}</strong>
                  <Arrow diagonal />
                </a>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <Brand />
        <span>© {year} MUCYO Chris Thecla. Built with purpose.</span>
        <a href="#home">BACK TO TOP ↑</a>
      </footer>

      <a className="wa-float" href={WHATSAPP_URL} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp">
        <SocialIcon name="whatsapp" size={22} />
      </a>
    </>
  );
}
