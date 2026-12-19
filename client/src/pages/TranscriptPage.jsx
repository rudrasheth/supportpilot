import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { inboxApi } from '../api/resources.js';
import { ErrorState, Loading, PageHeader, StatusPill } from '../components/index.js';
import { ChatMessage } from '../features/chat/ChatMessage.jsx';
import chat from '../features/chat/Chat.module.css';
import { sectionNumber } from '../features/layout/botSections.js';
import { useBot } from '../hooks/useBot.js';
import { formatDateTime } from '../lib/format.js';
import { queryKeys } from '../lib/queryKeys.js';
import page from './Page.module.css';

// Stored sources keep the title and match score; show the score where the live chat quotes text.
function toFootnotes(sources = []) {
  return sources.map((source, index) => ({
    number: index + 1,
    documentTitle: source.documentTitle,
    snippet: `Match score ${source.score.toFixed(2)}`,
  }));
}

export function TranscriptPage() {
  const bot = useBot();
  const { conversationId } = useParams();
  const { data, isPending, error, refetch } = useQuery({
    queryKey: queryKeys.transcript(bot.id, conversationId),
    queryFn: () => inboxApi.transcript(bot.id, conversationId),
  });

  return (
    <div className={page.stack}>
      <Link to=".." relative="path" className={`${page.small} mono`}>
        <ArrowLeft size={14} strokeWidth={1.5} aria-hidden="true" /> All conversations
      </Link>
      <PageHeader
        number={sectionNumber('conversations')}
        section="Transcript"
        title={data ? formatDateTime(data.conversation.startedAt) : 'Transcript'}
        description={
          data &&
          `${data.conversation.messageCount} messages · from ${data.conversation.origin ?? 'unknown site'}`
        }
      />

      {isPending && <Loading />}
      {error && <ErrorState error={error} onRetry={refetch} />}
      {data && (
        <div className={chat.log} style={{ maxHeight: 'none' }}>
          {data.messages.map((message) => (
            <div key={message.id} style={{ display: 'contents' }}>
              <ChatMessage
                role={message.role}
                content={message.content}
                answered={message.answered}
                sources={toFootnotes(message.sources)}
              />
              {message.rating && (
                <span
                  className={`${page.small} ${page.muted} mono`}
                  style={{ alignSelf: 'flex-start' }}
                >
                  Visitor rated <StatusPill status={message.rating} />
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
