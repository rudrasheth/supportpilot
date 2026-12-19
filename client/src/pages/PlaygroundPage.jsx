import { Send } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { playgroundApi } from '../api/resources.js';
import { Button, ErrorState, Field, PageHeader } from '../components/index.js';
import { ChatMessage } from '../features/chat/ChatMessage.jsx';
import styles from '../features/chat/Chat.module.css';
import { useChatStream } from '../features/chat/useChatStream.js';
import { sectionNumber } from '../features/layout/botSections.js';
import { useBot } from '../hooks/useBot.js';
import page from './Page.module.css';

const MAX_QUESTION = 500;

export function PlaygroundPage() {
  const bot = useBot();
  const send = useCallback((body, options) => playgroundApi.ask(bot.id, body, options), [bot.id]);
  const { messages, streaming, error, ask, reset } = useChatStream(send);
  const [question, setQuestion] = useState('');
  const logRef = useRef(null);

  // Keep the newest words in view as they stream in.
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [messages]);

  function submit(event) {
    event?.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || streaming) return;
    setQuestion('');
    ask(trimmed);
  }

  return (
    <div className={page.stack}>
      <PageHeader
        number={sectionNumber('playground')}
        section="Playground"
        title="Test the line"
        description="Ask what your visitors would. Answers use the same rules as the widget; nothing here is saved or counted."
        actions={
          messages.length > 0 && (
            <Button variant="ghost" onClick={reset}>
              Clear
            </Button>
          )
        }
      />

      {/* role=log + aria-busy: screen readers announce each finished answer, not every token. */}
      <div ref={logRef} className={styles.log} role="log" aria-live="polite" aria-busy={streaming}>
        {messages.length === 0 && (
          <p className={page.muted}>
            &ldquo;{bot.greeting}&rdquo; — try a question your documents answer, then one they
            don&apos;t. <Link to="../knowledge">Check the knowledge</Link> if answers look thin.
          </p>
        )}
        {messages.map((message, index) => (
          <ChatMessage
            // Messages are only ever appended, so the index is a stable key here.
            key={index}
            {...message}
            streaming={streaming && index === messages.length - 1}
          />
        ))}
      </div>

      {error && <ErrorState error={error} />}

      <form className={styles.composer} onSubmit={submit}>
        <Field
          as="textarea"
          label="Your question"
          value={question}
          maxLength={MAX_QUESTION}
          rows={2}
          hint={`${question.length}/${MAX_QUESTION} · Enter to send, Shift+Enter for a new line`}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) submit(event);
          }}
        />
        <Button type="submit" icon={Send} loading={streaming} disabled={!question.trim()}>
          Ask
        </Button>
      </form>
    </div>
  );
}
