import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useOutletContext } from 'react-router-dom';
import { botsApi } from '../api/resources.js';
import { queryKeys } from '../lib/queryKeys.js';

/** The bot loaded by BotLayout for every /bots/:botId page. */
export function useBot() {
  return useOutletContext().bot;
}

/** PATCH the bot and refresh it everywhere it's shown (sidebar, lists, pages). */
export function useUpdateBot(botId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes) => botsApi.update(botId, changes),
    onSuccess: (bot) => {
      queryClient.setQueryData(queryKeys.bot(botId), bot);
      queryClient.invalidateQueries({ queryKey: queryKeys.bots, exact: true });
    },
  });
}
