import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '../Button/Button.jsx';

const RESET_AFTER_MS = 2000;

/** Copies `text` and says so for a moment; the label change is announced to screen readers. */
export function CopyButton({ text, label = 'Copy', size = 'sm' }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), RESET_AFTER_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
  }

  return (
    <Button variant="secondary" size={size} icon={copied ? Check : Copy} onClick={copy}>
      <span aria-live="polite">{copied ? 'Copied' : label}</span>
    </Button>
  );
}

/**
 * A destructive action that needs a second click within a few seconds — lighter than a modal,
 * and still impossible to trigger by one stray click.
 */
export function ConfirmButton({
  onConfirm,
  children,
  confirmLabel = 'Click again to confirm',
  ...props
}) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return undefined;
    const timer = setTimeout(() => setArmed(false), RESET_AFTER_MS * 2);
    return () => clearTimeout(timer);
  }, [armed]);

  function handleClick() {
    if (armed) {
      setArmed(false);
      onConfirm();
    } else {
      setArmed(true);
    }
  }

  return (
    <Button variant="danger" onClick={handleClick} {...props}>
      <span aria-live="polite">{armed ? confirmLabel : children}</span>
    </Button>
  );
}
