import {
  ConfirmButton,
  EmptyState,
  ErrorState,
  Loading,
  StatusPill,
  Table,
} from '../../components/index.js';
import { formatDate, formatNumber } from '../../lib/format.js';
import styles from './Knowledge.module.css';

const SOURCE_LABELS = { pdf: 'PDF', text: 'Text', markdown: 'Markdown', paste: 'Pasted' };

/** The knowledge table, with its loading, error and empty states. Pure props: easy to test. */
export function DocumentList({ documents, isPending, error, onRetry, onDelete }) {
  if (isPending) return <Loading label="Reading the shelf" />;
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  if (documents.length === 0) {
    return (
      <EmptyState title="The shelf is empty.">
        Upload a file or paste text above. Until then the bot will politely say it doesn&apos;t
        know.
      </EmptyState>
    );
  }

  const columns = [
    {
      key: 'title',
      header: 'Document',
      render: (document) => (
        <>
          <span className={styles.docTitle}>{document.title}</span>
          {document.status === 'failed' && document.error && (
            <span className={styles.docError}>{document.error}</span>
          )}
        </>
      ),
    },
    { key: 'sourceType', header: 'Type', mono: true, render: (d) => SOURCE_LABELS[d.sourceType] },
    { key: 'status', header: 'Status', render: (d) => <StatusPill status={d.status} /> },
    {
      key: 'chunkCount',
      header: 'Chunks',
      align: 'right',
      mono: true,
      render: (d) => (d.status === 'ready' ? formatNumber(d.chunkCount) : '—'),
    },
    { key: 'createdAt', header: 'Added', mono: true, render: (d) => formatDate(d.createdAt) },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (document) => (
        <ConfirmButton size="sm" confirmLabel="Sure?" onConfirm={() => onDelete(document)}>
          Delete
        </ConfirmButton>
      ),
    },
  ];

  return <Table caption="Knowledge documents" columns={columns} rows={documents} />;
}
