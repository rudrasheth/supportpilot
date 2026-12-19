import { useQuery } from '@tanstack/react-query';
import { Link, Outlet, useParams } from 'react-router-dom';
import { botsApi } from '../../api/resources.js';
import { EmptyState, ErrorState, Loading } from '../../components/index.js';
import { queryKeys } from '../../lib/queryKeys.js';

/** Loads the bot once for all its pages; they read it with useBot(). */
export function BotLayout() {
  const { botId } = useParams();
  const {
    data: bot,
    isPending,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.bot(botId),
    queryFn: () => botsApi.get(botId),
  });

  if (isPending) return <Loading label="Connecting the line" />;
  if (error?.status === 404 || error?.status === 400) {
    return (
      <EmptyState
        title="No such line on this switchboard."
        action={<Link to="/bots">Back to your bots</Link>}
      >
        This bot doesn&apos;t exist, or it belongs to someone else.
      </EmptyState>
    );
  }
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  return <Outlet context={{ bot }} />;
}
