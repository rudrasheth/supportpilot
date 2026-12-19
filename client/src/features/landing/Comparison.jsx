import { Pill } from '../../components/index.js';
import { ChatMessage } from '../chat/ChatMessage.jsx';
import styles from './Comparison.module.css';

const QUESTIONS = ['Do you sell bicycles?', 'Are you open on Sunday?'];

const GENERIC_ANSWERS = [
  'Yes! We stock city bikes from ₹12,000 — visit our store today.',
  "We're open 24/7, every day of the year.",
];

const SOURCES = [
  {
    number: 1,
    documentTitle: 'faq.md',
    snippet: 'On Saturday and Sunday we open at 9 am and close at 11 pm.',
  },
];

/**
 * "Liar vs. librarian": the same two questions to a generic chatbot (confident and invented,
 * struck through) and to SupportPilot (honest "I don't know", then a cited answer). The product's
 * whole point, readable in five seconds.
 */
export function Comparison() {
  return (
    <div className={styles.compare}>
      <section className={`${styles.column} ${styles.generic}`} aria-labelledby="generic-title">
        <header className={styles.head}>
          <h3 id="generic-title">A generic chatbot</h3>
          <Pill tone="oxblood">made up</Pill>
        </header>
        {QUESTIONS.map((question, index) => (
          <div key={question} className={styles.exchange}>
            <ChatMessage role="user" content={question} />
            <p className={styles.invented}>
              <span className="visually-hidden">Invented answer: </span>
              {GENERIC_ANSWERS[index]}
            </p>
          </div>
        ))}
      </section>

      <section className={`${styles.column} ${styles.ours}`} aria-labelledby="ours-title">
        <header className={styles.head}>
          <h3 id="ours-title">SupportPilot</h3>
          <Pill tone="moss">checked</Pill>
        </header>
        <div className={styles.exchange}>
          <ChatMessage role="user" content={QUESTIONS[0]} />
          <ChatMessage
            role="assistant"
            answered={false}
            content="I don't know that one — it isn't in our documents. Leave your email and the team will reply."
          />
        </div>
        <div className={styles.exchange}>
          <ChatMessage role="user" content={QUESTIONS[1]} />
          <ChatMessage
            role="assistant"
            answered
            content="Yes, from 9 am to 11 pm [1]."
            sources={SOURCES}
          />
        </div>
      </section>
    </div>
  );
}
