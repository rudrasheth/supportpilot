import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { botsApi } from '../api/resources.js';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Field,
  Loading,
  PageHeader,
} from '../components/index.js';
import { accentVar } from '../lib/accents.js';
import { formatDate } from '../lib/format.js';
import { botNameSchema } from '../lib/forms.js';
import { queryKeys } from '../lib/queryKeys.js';
import styles from './BotsPage.module.css';

function CreateBotForm() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const create = useMutation({
    mutationFn: botsApi.create,
    onSuccess: (bot) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.bots, exact: true });
      navigate(`/bots/${bot.id}/knowledge`);
    },
    onError: (apiError) => setError(apiError.fieldErrors.name ?? apiError.message),
  });

  function handleSubmit(event) {
    event.preventDefault();
    const result = botNameSchema.safeParse(new FormData(event.currentTarget).get('name'));
    setError(result.success ? null : result.error.issues[0].message);
    if (result.success) create.mutate({ name: result.data });
  }

  return (
    <form className={styles.create} onSubmit={handleSubmit} noValidate>
      <Field
        name="name"
        label="New bot"
        placeholder="e.g. Chai & Code Café help desk"
        error={error}
        className={styles.createField}
      />
      <Button type="submit" icon={Plus} loading={create.isPending}>
        Open a line
      </Button>
    </form>
  );
}

function BotCard({ bot }) {
  return (
    <Card as="li" className={styles.card}>
      <span
        className={styles.swatch}
        style={{ background: accentVar(bot.accentColor) }}
        aria-hidden="true"
      />
      <h2 className={styles.name}>
        <Link to={`/bots/${bot.id}`} className={styles.link}>
          {bot.name}
        </Link>
      </h2>
      <p className={styles.greeting}>&ldquo;{bot.greeting}&rdquo;</p>
      <p className={styles.meta}>
        <span>{bot.allowedDomains.length} domain(s)</span>
        <span>Since {formatDate(bot.createdAt)}</span>
      </p>
    </Card>
  );
}

export function BotsPage() {
  const {
    data: bots,
    isPending,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.bots,
    queryFn: botsApi.list,
  });

  return (
    <>
      <PageHeader
        section="Switchboard"
        title="Your bots"
        description="Each bot answers from its own documents and lives on the sites you allow."
      />
      <CreateBotForm />

      {isPending && <Loading />}
      {error && <ErrorState error={error} onRetry={refetch} />}
      {bots?.length === 0 && (
        <EmptyState title="No lines open yet.">
          Name your first bot above, then give it something to read.
        </EmptyState>
      )}
      {bots?.length > 0 && (
        <ul className={styles.grid}>
          {bots.map((bot) => (
            <BotCard key={bot.id} bot={bot} />
          ))}
        </ul>
      )}
    </>
  );
}
