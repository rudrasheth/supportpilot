import { useCallback, useEffect, useRef, useState } from 'react';

const HISTORY_LIMIT = 6;

/**
 * Chat state for a streaming endpoint. `ask(send, question)` adds the question, then grows the
 * answer token by token from SSE events. Starting a new question (or leaving the page) aborts
 * the previous stream, which also cancels the LLM call on the server.
 *
 * @param {(body: object, options: { signal: AbortSignal, onEvent: Function }) => Promise<void>} send
 */
export function useChatStream(send) {
  const [messages, setMessages] = useState([]);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState(null);
  const controllerRef = useRef(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const updateLast = (changes) =>
    setMessages((current) => {
      const next = [...current];
      const last = next.at(-1);
      next[next.length - 1] = {
        ...last,
        ...(typeof changes === 'function' ? changes(last) : changes),
      };
      return next;
    });

  const ask = useCallback(
    async (question) => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;

      const history = messages
        .filter((message) => message.content)
        .slice(-HISTORY_LIMIT)
        .map(({ role, content }) => ({ role, content }));

      setError(null);
      setStreaming(true);
      setMessages((current) => [
        ...current,
        { role: 'user', content: question },
        { role: 'assistant', content: '', sources: [] },
      ]);

      try {
        await send(
          { question, history },
          {
            signal: controller.signal,
            onEvent: ({ event, data }) => {
              if (event === 'sources') updateLast({ sources: data.sources });
              if (event === 'token') updateLast((last) => ({ content: last.content + data.text }));
              if (event === 'done') updateLast({ answered: data.answered });
              if (event === 'error') setError(data);
            },
          },
        );
      } catch (streamError) {
        if (streamError.name !== 'AbortError') {
          setError(streamError);
          // Drop the empty answer bubble; the error explains what happened.
          setMessages((current) => (current.at(-1)?.content ? current : current.slice(0, -1)));
        }
      } finally {
        if (controllerRef.current === controller) setStreaming(false);
      }
    },
    [messages, send],
  );

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    setMessages([]);
    setError(null);
    setStreaming(false);
  }, []);

  return { messages, streaming, error, ask, reset };
}
