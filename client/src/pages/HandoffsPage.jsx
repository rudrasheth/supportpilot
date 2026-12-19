import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { inboxApi } from '../api/resources.js';
import {
  Button,
  EmptyState,
  ErrorState,
  Loading,
  PageHeader,
  SectionLabel,
  StatusPill,
  Table,
  useToast,
} from '../components/index.js';
import { sectionNumber } from '../features/layout/botSections.js';
import { useBot } from '../hooks/useBot.js';
import { formatDateTime } from '../lib/format.js';
import { queryKeys } from '../lib/queryKeys.js';
import page from './Page.module.css';

const EXCERPT_LENGTH = 140;
const excerpt = (text = '') =>
  text.length > EXCERPT_LENGTH ? `${text.slice(0, EXCERPT_LENGTH)}…` : text;

function HandoffRequests({ botId }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const {
    data: handoffs,
    isPending,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.handoffs(botId),
    queryFn: () => inboxApi.handoffs(botId),
  });
  const update = useMutation({
    mutationFn: ({ id, status }) => inboxApi.updateHandoff(botId, id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.handoffs(botId) }),
    onError: (apiError) => toast.error(apiError.message),
  });

  if (isPending) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (handoffs.length === 0) {
    return (
      <EmptyState title="Nobody's asked for a person yet.">
        When the bot can&apos;t help, visitors can leave their email. Requests arrive here.
      </EmptyState>
    );
  }

  const columns = [
    {
      key: 'email',
      header: 'Visitor',
      mono: true,
      render: (h) => <a href={`mailto:${h.email}`}>{h.email}</a>,
    },
    { key: 'message', header: 'Message', render: (h) => excerpt(h.message) },
    {
      key: 'createdAt',
      header: 'Received',
      mono: true,
      render: (h) => formatDateTime(h.createdAt),
    },
    { key: 'status', header: 'Status', render: (h) => <StatusPill status={h.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (h) => (
        <Button
          variant="secondary"
          size="sm"
          loading={update.isPending && update.variables?.id === h.id}
          onClick={() =>
            update.mutate({ id: h.id, status: h.status === 'new' ? 'contacted' : 'new' })
          }
        >
          {h.status === 'new' ? 'Mark contacted' : 'Mark new'}
        </Button>
      ),
    },
  ];
  return <Table caption="Handoff requests" columns={columns} rows={handoffs} />;
}

function Ratings({ botId }) {
  const {
    data: feedback,
    isPending,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.feedback(botId),
    queryFn: () => inboxApi.feedback(botId),
  });

  if (isPending) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (feedback.length === 0) {
    return (
      <p className={page.muted}>No ratings yet. Visitors can mark each answer helpful or not.</p>
    );
  }

  const columns = [
    { key: 'rating', header: 'Rating', render: (f) => <StatusPill status={f.rating} /> },
    {
      key: 'answer',
      header: 'Answer',
      render: (f) =>
        f.message ? (
          <Link to={`../conversations/${f.message.conversation}`} relative="path">
            {excerpt(f.message.content)}
          </Link>
        ) : (
          '—'
        ),
    },
    { key: 'comment', header: 'Comment', render: (f) => f.comment || '—' },
    { key: 'createdAt', header: 'When', mono: true, render: (f) => formatDateTime(f.createdAt) },
  ];
  return <Table caption="Answer ratings" columns={columns} rows={feedback} />;
}

export function HandoffsPage() {
  const bot = useBot();
  return (
    <div className={page.stack}>
      <PageHeader
        number={sectionNumber('handoffs')}
        section="Handoffs"
        title="Calls for a person"
        description="Visitors who left their email when the bot couldn't help. Reply, then mark them contacted."
      />
      <HandoffRequests botId={bot.id} />
      <section className={page.stackTight} aria-labelledby="ratings">
        <SectionLabel as="h2" number={sectionNumber('handoffs')}>
          <span id="ratings">Ratings</span>
        </SectionLabel>
        <Ratings botId={bot.id} />
      </section>
    </div>
  );
}
