import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { botsApi } from '../api/resources.js';
import { Button, Card, ConfirmButton, Field, PageHeader, useToast } from '../components/index.js';
import { sectionNumber } from '../features/layout/botSections.js';
import { useBot, useUpdateBot } from '../hooks/useBot.js';
import { ACCENTS, accentVar } from '../lib/accents.js';
import { queryKeys } from '../lib/queryKeys.js';
import page from './Page.module.css';
import styles from './SettingsPage.module.css';

function AccentPicker({ value, onChange }) {
  return (
    <fieldset className={styles.palette}>
      <legend className={styles.legend}>Widget accent</legend>
      {ACCENTS.map((accent) => (
        <label key={accent.value} className={styles.swatchLabel}>
          <input
            type="radio"
            name="accentColor"
            value={accent.value}
            checked={value === accent.value}
            onChange={() => onChange(accent.value)}
            className={styles.swatchInput}
          />
          <span
            className={styles.swatch}
            style={{ background: accentVar(accent.value) }}
            aria-hidden="true"
          />
          {accent.label}
        </label>
      ))}
    </fieldset>
  );
}

function DeleteBot({ bot }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const toast = useToast();
  const remove = useMutation({
    mutationFn: () => botsApi.remove(bot.id),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: queryKeys.bot(bot.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.bots, exact: true });
      toast.success(`${bot.name} was disconnected.`);
      navigate('/bots');
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <Card className={page.dangerZone}>
      <h2 className={page.cardTitle}>Disconnect this bot</h2>
      <p className={`${page.muted} ${styles.dangerText}`}>
        Deletes the bot with all its documents, conversations and requests. This can&apos;t be
        undone, and the widget stops working on every site at once.
      </p>
      <ConfirmButton onConfirm={() => remove.mutate()} loading={remove.isPending}>
        Delete bot
      </ConfirmButton>
    </Card>
  );
}

export function SettingsPage() {
  const bot = useBot();
  const toast = useToast();
  const update = useUpdateBot(bot.id);
  const [form, setForm] = useState({
    name: bot.name,
    greeting: bot.greeting,
    confidenceThreshold: bot.confidenceThreshold,
    accentColor: bot.accentColor,
  });
  const [errors, setErrors] = useState({});

  const set = (field) => (value) => setForm((current) => ({ ...current, [field]: value }));

  function handleSubmit(event) {
    event.preventDefault();
    update.mutate(form, {
      onSuccess: () => {
        setErrors({});
        toast.success('Settings saved.');
      },
      onError: (error) => {
        setErrors(error.fieldErrors);
        toast.error(error.message);
      },
    });
  }

  return (
    <div className={page.stack}>
      <PageHeader number={sectionNumber('settings')} section="Settings" title="How it sounds" />

      <Card>
        <form className={page.stackTight} onSubmit={handleSubmit} noValidate>
          <Field
            label="Name"
            value={form.name}
            onChange={(event) => set('name')(event.target.value)}
            error={errors.name}
            maxLength={60}
          />
          <Field
            as="textarea"
            label="Greeting"
            hint="The first thing visitors read when they open the chat."
            value={form.greeting}
            onChange={(event) => set('greeting')(event.target.value)}
            error={errors.greeting}
            maxLength={280}
            rows={3}
          />
          <Field
            type="range"
            label={`Confidence threshold — ${form.confidenceThreshold.toFixed(2)}`}
            hint="Higher means the bot says “I don't know” more often instead of risking a weak answer."
            min={0.5}
            max={0.95}
            step={0.01}
            value={form.confidenceThreshold}
            onChange={(event) => set('confidenceThreshold')(Number(event.target.value))}
            className={styles.range}
          />
          <AccentPicker value={form.accentColor} onChange={set('accentColor')} />
          <div>
            <Button type="submit" loading={update.isPending}>
              Save settings
            </Button>
          </div>
        </form>
      </Card>

      <DeleteBot bot={bot} />
    </div>
  );
}
