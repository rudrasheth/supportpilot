import { useMutation, useQueryClient } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { botsApi } from '../api/resources.js';
import {
  Button,
  Card,
  ConfirmButton,
  CopyButton,
  Field,
  PageHeader,
  SectionLabel,
  useToast,
} from '../components/index.js';
import { sectionNumber } from '../features/layout/botSections.js';
import { useBot, useUpdateBot } from '../hooks/useBot.js';
import { queryKeys } from '../lib/queryKeys.js';
import { widgetSnippet } from '../lib/widget.js';
import page from './Page.module.css';

function AllowedDomains({ bot }) {
  const toast = useToast();
  const update = useUpdateBot(bot.id);
  const [text, setText] = useState(bot.allowedDomains.join('\n'));
  const [error, setError] = useState(null);

  function handleSubmit(event) {
    event.preventDefault();
    const allowedDomains = text
      .split(/[\n,]/)
      .map((domain) => domain.trim())
      .filter(Boolean);
    update.mutate(
      { allowedDomains },
      {
        onSuccess: (saved) => {
          setText(saved.allowedDomains.join('\n'));
          setError(null);
          toast.success('Allowed domains saved.');
        },
        onError: (apiError) => {
          const fieldError = Object.entries(apiError.fieldErrors).find(([path]) =>
            path.startsWith('allowedDomains'),
          );
          const line = fieldError && Number(fieldError[0].split('.')[1]) + 1;
          setError(fieldError ? `Line ${line}: ${fieldError[1]}` : apiError.message);
        },
      },
    );
  }

  return (
    <Card>
      <h2 className={page.cardTitle}>Allowed domains</h2>
      <form className={page.stackTight} onSubmit={handleSubmit} noValidate>
        <Field
          as="textarea"
          label="One per line"
          hint="Only pages on these hostnames can use the bot. Full URLs are fine; we keep the hostname. localhost works while you develop."
          value={text}
          onChange={(event) => setText(event.target.value)}
          error={error}
          rows={4}
          placeholder={'chaiandcode.cafe\nwww.chaiandcode.cafe'}
        />
        <div>
          <Button type="submit" variant="secondary" loading={update.isPending}>
            Save domains
          </Button>
        </div>
      </form>
    </Card>
  );
}

function SiteKey({ bot }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const rotate = useMutation({
    mutationFn: () => botsApi.rotateKey(bot.id),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.bot(bot.id), updated);
      toast.success('New key issued. Update the snippet on your site.');
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <Card>
      <h2 className={page.cardTitle}>Site key</h2>
      <p className={`${page.muted} ${page.small}`}>
        Public by design (it sits in your page source). Rotate it if someone copied your widget to
        another site: the old key stops working immediately.
      </p>
      <p className="mono" style={{ margin: 'var(--space-3) 0', overflowWrap: 'anywhere' }}>
        {bot.siteKey}
      </p>
      <ConfirmButton icon={RefreshCw} onConfirm={() => rotate.mutate()} loading={rotate.isPending}>
        Rotate key
      </ConfirmButton>
    </Card>
  );
}

export function InstallPage() {
  const bot = useBot();
  const snippet = widgetSnippet(bot.siteKey);

  return (
    <div className={page.stack}>
      <PageHeader
        number={sectionNumber('install')}
        section="Install"
        title="One line on your site"
        description="Paste this just before </body> on every page where the chat should appear."
      />

      <Card>
        <SectionLabel>Snippet</SectionLabel>
        <pre className={`${page.snippet} mono`} style={{ margin: 'var(--space-3) 0' }}>
          {snippet}
        </pre>
        <CopyButton text={snippet} label="Copy snippet" />
      </Card>

      <div className={page.columns}>
        <AllowedDomains bot={bot} />
        <SiteKey bot={bot} />
      </div>
    </div>
  );
}
