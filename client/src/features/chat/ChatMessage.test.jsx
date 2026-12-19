import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ChatMessage } from './ChatMessage.jsx';

const sources = [
  { number: 1, documentTitle: 'Opening hours.pdf', snippet: 'Weekends from 9am.' },
  { number: 2, documentTitle: 'Parking.md', snippet: 'Free parking behind the café.' },
];

describe('ChatMessage', () => {
  it('renders [n] citations as superscript footnote links', () => {
    render(
      <ChatMessage
        role="assistant"
        content="We open at 9am [1] and parking is free [2]."
        sources={sources}
        answered
      />,
    );

    const first = screen.getByRole('link', { name: 'Source 1' });
    expect(first.closest('sup')).not.toBeNull();
    expect(first).toHaveTextContent('[1]');
    expect(screen.getByRole('link', { name: 'Source 2' })).toBeInTheDocument();
  });

  it('lists sources as footnotes with the document title and quoted snippet', async () => {
    render(<ChatMessage role="assistant" content="At 9am [1]." sources={sources} answered />);

    await userEvent.click(screen.getByText('Sources (2)'));

    expect(screen.getByText('Opening hours.pdf')).toBeVisible();
    expect(screen.getByText('Weekends from 9am.').tagName).toBe('BLOCKQUOTE');
    // Each [n] link points at its footnote.
    const target = screen.getByRole('link', { name: 'Source 1' }).getAttribute('href');
    expect(document.querySelector(target)).toHaveTextContent('Opening hours.pdf');
  });

  it('marks a fallback answer as unanswered and shows no sources', () => {
    render(
      <ChatMessage role="assistant" content="I'm not sure about that one." answered={false} />,
    );

    expect(screen.getByText('unanswered')).toBeInTheDocument();
    expect(screen.queryByText(/Sources/)).not.toBeInTheDocument();
  });

  it('shows model output as text, never as HTML', () => {
    render(<ChatMessage role="assistant" content={'<img src=x onerror="alert(1)">'} answered />);

    expect(screen.getByText('<img src=x onerror="alert(1)">')).toBeInTheDocument();
    expect(document.querySelector('img')).toBeNull();
  });

  it('shows the typing cursor while streaming and hides sources until done', () => {
    const { container } = render(
      <ChatMessage role="assistant" content="We open" sources={sources} streaming />,
    );

    expect(container).toHaveTextContent('▍');
    expect(screen.queryByText(/Sources/)).not.toBeInTheDocument();
  });
});
