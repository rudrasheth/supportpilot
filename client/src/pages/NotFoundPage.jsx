import { Link } from 'react-router-dom';
import { EmptyState } from '../components/index.js';

export function NotFoundPage() {
  return (
    <main style={{ padding: 'var(--space-8) var(--space-5)' }}>
      <EmptyState title="Wrong number." action={<Link to="/">Back to the front desk</Link>}>
        There&apos;s nothing at this address.
      </EmptyState>
    </main>
  );
}
