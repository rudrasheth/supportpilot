import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/resources.js';
import { queryKeys } from '../lib/queryKeys.js';

/** The current user (null when logged out). Cached, so every component can ask cheaply. */
export function useSession() {
  return useQuery({ queryKey: queryKeys.me, queryFn: authApi.me, staleTime: 5 * 60 * 1000 });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: authApi.logout,
    onSettled: () => {
      // Drop every cached screen, so the next user never sees the previous one's data.
      queryClient.clear();
      queryClient.setQueryData(queryKeys.me, null);
      navigate('/');
    },
  });
}
