import { Navigate, useLocation } from 'react-router-dom';
import { ErrorState, Loading } from '../../components/index.js';
import { useSession } from '../../hooks/useSession.js';

/** Logged-out visitors go to /login, which sends them back here afterwards. */
export function RequireAuth({ children }) {
  const { data: user, isPending, error, refetch } = useSession();
  const location = useLocation();

  if (isPending) return <Loading label="Checking your session" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}
