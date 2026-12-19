import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { documentsApi, inboxApi, statsApi } from '../api/resources.js';
import {
  Card,
  EmptyState,
  ErrorState,
  Loading,
  PageHeader,
  StatStrip,
  Tabs,
} from '../components/index.js';
import { sectionNumber } from '../features/layout/botSections.js';
import { toFigures } from '../features/overview/figures.js';
import { useBot } from '../hooks/useBot.js';
import { formatRelative } from '../lib/format.js';
import { queryKeys } from '../lib/queryKeys.js';
import page from './Page.module.css';

// Recharts is most of the bundle's weight and only this page draws charts, so it loads on demand.
const chartsModule = () => import('../features/overview/ActivityCharts.jsx');
const QuestionsChart = lazy(() => chartsModule().then((m) => ({ default: m.QuestionsChart })));
const ConversationsChart = lazy(() =>
  chartsModule().then((m) => ({ default: m.ConversationsChart })),
);

const RECENT_COUNT = 5;
const RANGES = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
];

function RecentConversations({ botId }) {
  const { data } = useQuery({
    queryKey: queryKeys.conversations(botId, 1),
    queryFn: () => inboxApi.conversations(botId, 1),
  });
  const conversations = data?.conversations.slice(0, RECENT_COUNT) ?? [];

  return (
    <Card>
      <h2 className={page.cardTitle}>Recent conversations</h2>
      {conversations.length === 0 ? (
        <p className={page.muted}>No calls yet. Quiet night on the switchboard.</p>
      ) : (
        <ul className={page.list}>
          {conversations.map((conversation) => (
            <li key={conversation.id} className={page.listItem}>
              <Link to={`conversations/${conversation.id}`}>
                {conversation.messageCount} messages
              </Link>
              <span className={`${page.muted} ${page.small} mono`}>
                {formatRelative(conversation.lastMessageAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function TopGaps({ questions }) {
  return (
    <Card>
      <h2 className={page.cardTitle}>Most-asked gaps</h2>
      {questions.length === 0 ? (
        <p className={page.muted}>No unanswered questions. Quiet night on the switchboard.</p>
      ) : (
        <ul className={page.list}>
          {questions.map((question) => (
            <li key={question.id} className={page.listItem}>
              <Link to="unanswered">{question.question}</Link>
              <span className={`${page.muted} ${page.small} mono`}>×{question.occurrences}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function OverviewPage() {
  const bot = useBot();
  const [range, setRange] = useState('7d');
  const stats = useQuery({
    queryKey: queryKeys.stats(bot.id, range),
    queryFn: () => statsApi.get(bot.id, range),
    // Keep the current figures on screen while the other range loads.
    placeholderData: keepPreviousData,
  });
  const documents = useQuery({
    queryKey: queryKeys.documents(bot.id),
    queryFn: () => documentsApi.list(bot.id),
  });

  return (
    <div className={page.stack}>
      <PageHeader
        number={sectionNumber('')}
        section="Overview"
        title={bot.name}
        description={bot.greeting}
      />

      {documents.data?.length === 0 && (
        <EmptyState
          title="This line has nothing to read yet."
          action={<Link to="knowledge">Add knowledge</Link>}
        >
          Upload an FAQ, a menu or a policy and the bot will answer from it.
        </EmptyState>
      )}

      <Tabs label="Time range" items={RANGES} value={range} onChange={setRange} />

      {stats.isPending && <Loading label="Reading the figures" />}
      {stats.error && <ErrorState error={stats.error} onRetry={stats.refetch} />}
      {stats.data && (
        <>
          <StatStrip items={toFigures(stats.data.totals)} />
          <Suspense fallback={<Loading label="Drawing the charts" />}>
            <div className={page.columns}>
              <QuestionsChart daily={stats.data.daily} />
              <ConversationsChart daily={stats.data.daily} />
            </div>
          </Suspense>
          <div className={page.columns}>
            <RecentConversations botId={bot.id} />
            <TopGaps questions={stats.data.topUnanswered} />
          </div>
        </>
      )}
    </div>
  );
}
