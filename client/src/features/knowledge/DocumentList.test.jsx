import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DocumentList } from './DocumentList.jsx';

const baseProps = {
  documents: [],
  isPending: false,
  error: null,
  onRetry: vi.fn(),
  onDelete: vi.fn(),
};

const documents = [
  {
    id: 'a',
    title: 'Menu.pdf',
    sourceType: 'pdf',
    status: 'ready',
    chunkCount: 12,
    createdAt: '2026-12-01T10:00:00Z',
  },
  {
    id: 'b',
    title: 'Scan.pdf',
    sourceType: 'pdf',
    status: 'failed',
    error: 'No readable text found.',
    chunkCount: 0,
    createdAt: '2026-12-02T10:00:00Z',
  },
  {
    id: 'c',
    title: 'FAQ',
    sourceType: 'paste',
    status: 'processing',
    chunkCount: 0,
    createdAt: '2026-12-03T10:00:00Z',
  },
];

describe('DocumentList', () => {
  it('shows a loading state', () => {
    render(<DocumentList {...baseProps} isPending />);
    expect(screen.getByRole('status')).toHaveTextContent(/reading the shelf/i);
  });

  it('shows the error with a retry button', async () => {
    const onRetry = vi.fn();
    render(
      <DocumentList {...baseProps} error={new Error('Server unavailable')} onRetry={onRetry} />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Server unavailable');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('shows editorial copy when there are no documents', () => {
    render(<DocumentList {...baseProps} />);
    expect(screen.getByRole('heading', { name: 'The shelf is empty.' })).toBeInTheDocument();
  });

  it('lists documents with their status, chunk count and failure reason', () => {
    render(<DocumentList {...baseProps} documents={documents} />);
    const [, readyRow, failedRow, processingRow] = screen.getAllByRole('row');

    expect(within(readyRow).getByText('ready')).toBeInTheDocument();
    expect(within(readyRow).getByText('12')).toBeInTheDocument();
    expect(within(failedRow).getByText('failed')).toBeInTheDocument();
    expect(within(failedRow).getByText('No readable text found.')).toBeInTheDocument();
    expect(within(processingRow).getByText('processing')).toBeInTheDocument();
    expect(within(processingRow).getByText('—')).toBeInTheDocument();
  });

  it('deletes only after a second click', async () => {
    const onDelete = vi.fn();
    render(<DocumentList {...baseProps} documents={documents.slice(0, 1)} onDelete={onDelete} />);
    const button = screen.getByRole('button', { name: 'Delete' });

    await userEvent.click(button);
    expect(onDelete).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Sure?' }));
    expect(onDelete).toHaveBeenCalledWith(documents[0]);
  });
});
