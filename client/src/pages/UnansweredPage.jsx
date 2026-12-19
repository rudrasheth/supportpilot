import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { inboxApi } from '../api/resources.js';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Field,
  Loading,
  PageHeader,
  Tabs,
  useToast,
} from '../components/index.js';
import { sectionNumber } from '../features/layout/botSections.js';
import { useBot } from '../hooks/useBot.js';
import { formatRelative } from '../lib/format.js';
import { queryKeys } from '../lib/queryKeys.js';
import page from './Page.module.css';
import styles from './UnansweredPage.module.css';

const STATUS_TABS = [
  { value: 'open', label: 'Open' },
  { value: 'resolved', label: 'Resolved' },
];

function QuestionCard({ question, onUpdate, busy }) {
  const [answering, setAnswering] = useState(false);
  const [answer, setAnswer] = useState('');
  const isOpen = question.status === 'open';

  function saveFaq(event) {
    event.preventDefault();
    if (answer.trim()) onUpdate({ answer: answer.trim() });
  }

  return (
    <Card as="li" className={styles.question}>
      <div className={styles.head}>
        <h2 className={styles.text}>{question.question}</h2>
        <span className={styles.count} title="Times asked">
          ×{question.occurrences}
        </span>
      </div>
      <p className={`${page.small} ${page.muted} mono`}>
        Last asked {formatRelative(question.lastAskedAt)} · best match{' '}
        {question.bestScore?.toFixed(2) ?? '—'}
      </p>

      {answering ? (
        <form className={page.stackTight} onSubmit={saveFaq}>
          <Field
            as="textarea"
            label="Answer"
            hint="Saved as a new knowledge document, so the bot can answer this next time."
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            rows={3}
            maxLength={4000}
            autoFocus
          />
          <div className={page.row}>
            <Button type="submit" size="sm" loading={busy} disabled={!answer.trim()}>
              Save as FAQ
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setAnswering(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className={page.row}>
          {isOpen && (
            <Button size="sm" onClick={() => setAnswering(true)}>
              Add as FAQ
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            loading={busy}
            onClick={() => onUpdate({ status: isOpen ? 'resolved' : 'open' })}
          >
            {isOpen ? 'Mark resolved' : 'Reopen'}
          </Button>
        </div>
      )}
    </Card>
  );
}

export function UnansweredPage() {
  const bot = useBot();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState('open');
  const {
    data: questions,
    isPending,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.unanswered(bot.id, status),
    queryFn: () => inboxApi.unanswered(bot.id, status),
  });

  const update = useMutation({
    mutationFn: ({ id, changes }) => inboxApi.updateUnanswered(bot.id, id, changes),
    onSuccess: (result, { changes }) => {
      queryClient.invalidateQueries({ queryKey: ['bots', bot.id, 'unanswered'] });
      if (result.document) {
        queryClient.invalidateQueries({ queryKey: queryKeys.documents(bot.id) });
        toast.success('Added to knowledge. The bot will answer this from now on.');
      } else {
        toast.success(changes.status === 'resolved' ? 'Marked resolved.' : 'Reopened.');
      }
    },
    onError: (apiError) => toast.error(apiError.message),
  });

  return (
    <div className={page.stack}>
      <PageHeader
        number={sectionNumber('unanswered')}
        section="Unanswered"
        title="Questions the bot couldn't take"
        description="Asked by visitors and not covered by your documents. Most-asked first."
      />
      <Tabs label="Question status" items={STATUS_TABS} value={status} onChange={setStatus} />

      {isPending && <Loading />}
      {error && <ErrorState error={error} onRetry={refetch} />}
      {questions?.length === 0 && (
        <EmptyState
          title={status === 'open' ? 'No unanswered questions.' : 'Nothing resolved yet.'}
        >
          {status === 'open'
            ? 'Quiet night on the switchboard.'
            : 'Resolved questions are kept here.'}
        </EmptyState>
      )}
      {questions?.length > 0 && (
        <ul className={styles.list}>
          {[...questions]
            .sort((a, b) => b.occurrences - a.occurrences)
            .map((question) => (
              <QuestionCard
                key={question.id}
                question={question}
                busy={update.isPending && update.variables?.id === question.id}
                onUpdate={(changes) => update.mutate({ id: question.id, changes })}
              />
            ))}
        </ul>
      )}
    </div>
  );
}
