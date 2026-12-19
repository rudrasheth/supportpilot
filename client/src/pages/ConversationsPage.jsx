import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { inboxApi } from '../api/resources.js';
import { Button, EmptyState, ErrorState, Loading, PageHeader, Table } from '../components/index.js';
import { sectionNumber } from '../features/layout/botSections.js';
import { useBot } from '../hooks/useBot.js';
import { formatDateTime, formatRelative } from '../lib/format.js';
import { queryKeys } from '../lib/queryKeys.js';
import page from './Page.module.css';

function hostOf(origin) {
  try {
    return new URL(origin).hostname;
  } catch {
    return '—';
  }
}

const COLUMNS = [
  {
    key: 'startedAt',
    header: 'Started',
    mono: true,
    render: (c) => <Link to={c.id}>{formatDateTime(c.startedAt)}</Link>,
  },
  {
    key: 'lastMessageAt',
    header: 'Last message',
    mono: true,
    render: (c) => formatRelative(c.lastMessageAt),
  },
  { key: 'messageCount', header: 'Messages', align: 'right', mono: true },
  { key: 'origin', header: 'Site', mono: true, render: (c) => hostOf(c.origin) },
];

export function ConversationsPage() {
  const bot = useBot();
  const [pageNumber, setPageNumber] = useState(1);
  const { data, isPending, error, refetch, isPlaceholderData } = useQuery({
    queryKey: queryKeys.conversations(bot.id, pageNumber),
    queryFn: () => inboxApi.conversations(bot.id, pageNumber),
    // Keep showing the current page while the next one loads, instead of flashing "loading".
    placeholderData: keepPreviousData,
  });

  return (
    <div className={page.stack}>
      <PageHeader
        number={sectionNumber('conversations')}
        section="Conversations"
        title="Every call on the line"
        description="Full transcripts of what visitors asked through the widget."
      />

      {isPending && <Loading />}
      {error && <ErrorState error={error} onRetry={refetch} />}
      {data?.total === 0 && (
        <EmptyState title="No calls yet.">
          Once the widget is on your site, conversations land here. Quiet night on the switchboard.
        </EmptyState>
      )}
      {data?.total > 0 && (
        <>
          <Table caption="Conversations" columns={COLUMNS} rows={data.conversations} />
          <div
            className={page.row}
            style={{ justifyContent: 'space-between', alignItems: 'center' }}
          >
            <span className={`${page.muted} mono`}>
              Page {data.page} of {data.pages} · {data.total} total
            </span>
            <div className={page.row}>
              <Button
                variant="secondary"
                size="sm"
                disabled={pageNumber === 1}
                onClick={() => setPageNumber((n) => n - 1)}
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={isPlaceholderData || pageNumber >= data.pages}
                onClick={() => setPageNumber((n) => n + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
