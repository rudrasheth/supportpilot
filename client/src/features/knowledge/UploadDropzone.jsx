import { Upload } from 'lucide-react';
import { useState } from 'react';
import { cx } from '../../lib/cx.js';
import { formatBytes } from '../../lib/format.js';
import styles from './Knowledge.module.css';

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED = ['.pdf', '.txt', '.md'];

/** Same rules as the server, checked first so a wrong file fails instantly, not after uploading. */
export function checkFile(file) {
  const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
  if (!ACCEPTED.includes(extension)) return 'Only PDF, .txt and .md files are supported.';
  if (file.size > MAX_BYTES) return `That file is ${formatBytes(file.size)}; the limit is 5 MB.`;
  return null;
}

/** Click-to-pick or drag-and-drop. The real <input type="file"> keeps it keyboard-accessible. */
export function UploadDropzone({ onFile, busy }) {
  const [dragging, setDragging] = useState(false);

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) onFile(file);
  }

  return (
    <label
      className={cx(styles.dropzone, dragging && styles.dragging)}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      <Upload size={20} strokeWidth={1.5} aria-hidden="true" />
      <span className={styles.dropTitle}>
        {busy ? 'Uploading…' : 'Drop a file here, or choose one'}
      </span>
      <span className="mono" style={{ fontSize: 12, color: 'var(--graphite)' }}>
        PDF · TXT · MD — UP TO 5 MB
      </span>
      <input
        type="file"
        accept={ACCEPTED.join(',')}
        className={styles.fileInput}
        disabled={busy}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = '';
        }}
      />
    </label>
  );
}
