import { Link } from 'react-router-dom';
import { buttonClassName, LiveDot, SectionLabel, StatStrip } from '../components/index.js';
import { ThemeToggle } from '../components/ThemeToggle/ThemeToggle.jsx';
import { ChatMessage } from '../features/chat/ChatMessage.jsx';
import { Comparison } from '../features/landing/Comparison.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useLiveWidget } from '../hooks/useLiveWidget.js';
import { useSession } from '../hooks/useSession.js';
import styles from './LandingPage.module.css';

const STEPS = [
  {
    title: 'Give it your documents',
    body: 'Upload the FAQ, the menu, the returns policy — PDF, text or Markdown — or paste them in.',
  },
  {
    title: 'Paste one line on your site',
    body: 'A single script tag. It only works on the domains you allow, and never inherits your page’s CSS.',
  },
  {
    title: 'It answers, with sources',
    body: 'Every answer cites the passage it came from. When your documents don’t say, it says so and takes a message.',
  },
];

const PANEL_SOURCES = [
  {
    number: 1,
    documentTitle: 'Opening hours.pdf',
    snippet: 'We open at 7:30 am on weekdays and 9 am on weekends.',
  },
];

export function LandingPage() {
  useDocumentTitle(null);
  const { data: user } = useSession();
  const hasLiveWidget = useLiveWidget();

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link to="/" className={styles.brand}>
          SupportPilot
        </Link>
        <nav className={styles.nav} aria-label="Account">
          <ThemeToggle />
          {user ? (
            <Link to="/bots" className={buttonClassName({ variant: 'secondary', size: 'sm' })}>
              Open the switchboard
            </Link>
          ) : (
            <>
              <Link to="/login" className={buttonClassName({ variant: 'ghost', size: 'sm' })}>
                Log in
              </Link>
              <Link to="/signup" className={buttonClassName({ size: 'sm' })}>
                Start free
              </Link>
            </>
          )}
        </nav>
      </header>

      <main>
        <section className={styles.hero}>
          <div className={styles.heroText}>
            <SectionLabel number={1}>Front desk</SectionLabel>
            <h1 className={styles.headline}>
              Your FAQ, <mark className={styles.mark}>on call</mark> at 3&nbsp;a.m.
            </h1>
            <p className={styles.lede}>
              SupportPilot answers your customers only from your own documents, shows the source
              for every answer, and says &ldquo;I don&apos;t know&rdquo; instead of making things
              up.
            </p>
            <div className={styles.actions}>
              <Link to="/signup" className={buttonClassName()}>
                Open a line — free
              </Link>
              <a href="#difference" className={buttonClassName({ variant: 'ghost' })}>
                See the difference
              </a>
            </div>
          </div>

          <figure className={styles.panel} aria-label="Example answer from the widget">
            <p className={styles.panelHead}>
              <LiveDot /> Line open · Chai &amp; Code Café
            </p>
            <div className={styles.panelBody}>
              <ChatMessage role="user" content="What time do you open on Sunday?" />
              <ChatMessage
                role="assistant"
                content="On weekends we open at 9 am [1]."
                sources={PANEL_SOURCES}
                answered
              />
            </div>
            <figcaption className={styles.caption}>
              FIG. 1 — An answer with its footnote.
              {hasLiveWidget && ' The live one is in the corner: press ASK.'}
            </figcaption>
          </figure>
        </section>

        <section id="difference" className={styles.section} aria-labelledby="difference-title">
          <SectionLabel number={2}>The difference</SectionLabel>
          <h2 id="difference-title" className={styles.sectionTitle}>
            Most chatbots guess. <mark className={styles.mark}>Ours checks.</mark>
          </h2>
          <Comparison />
        </section>

        <section className={styles.figures} aria-label="Principles">
          <StatStrip
            items={[
              { label: 'Answers made up', value: '0', note: 'It only uses your documents.' },
              { label: 'Hours on call', value: '24/7', note: 'Including the 3 a.m. ones.' },
              { label: 'Lines of code', value: '1', note: 'One script tag on your site.' },
            ]}
          />
        </section>

        <section id="how" className={styles.section} aria-labelledby="how-title">
          <SectionLabel number={3}>How it works</SectionLabel>
          <h2 id="how-title" className={styles.sectionTitle}>
            Three steps. No training.
          </h2>
          <ol className={styles.steps}>
            {STEPS.map((step, index) => (
              <li key={step.title} className={styles.step}>
                <span className={styles.stepNumber}>{String(index + 1).padStart(2, '0')}</span>
                <h3 className={styles.stepTitle}>{step.title}</h3>
                <p className={styles.stepBody}>{step.body}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className={styles.footer}>
        <span>SupportPilot</span>
        <span>Every answer checked against your documents.</span>
      </footer>
    </div>
  );
}
