import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { documentsApi } from '../api/resources.js';
import { Button, Card, Field, PageHeader, useToast } from '../components/index.js';
import { DocumentList } from '../features/knowledge/DocumentList.jsx';
import { checkFile, UploadDropzone } from '../features/knowledge/UploadDropzone.jsx';
import { sectionNumber } from '../features/layout/botSections.js';
import { useBot } from '../hooks/useBot.js';
import { queryKeys } from '../lib/queryKeys.js';
import page from './Page.module.css';

const POLL_MS = 2000;
const MAX_PASTE_CHARS = 90_000;

function PasteForm({ botId, onAdded }) {
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [errors, setErrors] = useState({});
  const paste = useMutation({
    mutationFn: (body) => documentsApi.paste(botId, body),
    onSuccess: () => {
      setTitle('');
      setText('');
      setErrors({});
      toast.success('Added. Processing now.');
      onAdded();
    },
    onError: (error) => {
      setErrors(error.fieldErrors);
      if (!Object.keys(error.fieldErrors).length) toast.error(error.message);
    },
  });

  function handleSubmit(event) {
    event.preventDefault();
    const missing = {
      ...(!title.trim() && { title: 'Give it a title' }),
      ...(!text.trim() && { text: 'Paste some text' }),
    };
    setErrors(missing);
    if (Object.keys(missing).length === 0) paste.mutate({ title, text });
  }

  return (
    <form className={page.stackTight} onSubmit={handleSubmit} noValidate>
      <Field
        label="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        error={errors.title}
        maxLength={120}
        placeholder="e.g. Opening hours & parking"
      />
      <Field
        as="textarea"
        label="Text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        error={errors.text}
        hint={`${text.length.toLocaleString()} / ${MAX_PASTE_CHARS.toLocaleString()} characters`}
        maxLength={MAX_PASTE_CHARS}
        rows={6}
      />
      <div>
        <Button type="submit" variant="secondary" loading={paste.isPending}>
          Add text
        </Button>
      </div>
    </form>
  );
}

export function KnowledgePage() {
  const bot = useBot();
  const toast = useToast();
  const queryClient = useQueryClient();
  const documentsKey = queryKeys.documents(bot.id);

  const documents = useQuery({
    queryKey: documentsKey,
    queryFn: () => documentsApi.list(bot.id),
    // Ingestion finishes after the upload responds; keep checking while anything is processing.
    refetchInterval: (query) =>
      query.state.data?.some((document) => document.status === 'processing') ? POLL_MS : false,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: documentsKey });

  const upload = useMutation({
    mutationFn: (file) => documentsApi.upload(bot.id, file),
    onSuccess: (document) => {
      toast.success(`“${document.title}” uploaded. Processing now.`);
      refresh();
    },
    onError: (error) => toast.error(error.message),
  });

  const remove = useMutation({
    mutationFn: (document) => documentsApi.remove(bot.id, document.id),
    onSuccess: () => {
      toast.success('Document removed. The bot no longer answers from it.');
      refresh();
    },
    onError: (error) => toast.error(error.message),
  });

  function handleFile(file) {
    const problem = checkFile(file);
    if (problem) toast.error(problem);
    else upload.mutate(file);
  }

  return (
    <div className={page.stack}>
      <PageHeader
        number={sectionNumber('knowledge')}
        section="Knowledge"
        title="What the bot has read"
        description="The bot answers only from these. Anything they don't cover, it says it doesn't know."
      />

      <div className={page.columns}>
        <Card>
          <h2 className={page.cardTitle}>Upload a file</h2>
          <UploadDropzone onFile={handleFile} busy={upload.isPending} />
        </Card>
        <Card>
          <h2 className={page.cardTitle}>Or paste text</h2>
          <PasteForm botId={bot.id} onAdded={refresh} />
        </Card>
      </div>

      <DocumentList
        documents={documents.data ?? []}
        isPending={documents.isPending}
        error={documents.error}
        onRetry={documents.refetch}
        onDelete={(document) => remove.mutate(document)}
      />
    </div>
  );
}
