import { extractText, normalizeText } from '../../src/services/textExtraction.js';
import { ApiError } from '../../src/utils/ApiError.js';

describe('normalizeText', () => {
  it('strips a BOM, unifies line endings and collapses spaces but keeps paragraph breaks', () => {
    const raw = `${String.fromCharCode(0xfeff)}Menu\r\n\r\n\r\n\r\nChai   latte  \t ₹120\r\n`;
    expect(normalizeText(raw)).toBe('Menu\n\nChai latte ₹120');
  });
});

describe('extractText', () => {
  it('reads .txt and .md files as UTF-8', async () => {
    await expect(extractText(Buffer.from('# FAQ\n\nWi-Fi is free.'), 'markdown')).resolves.toBe(
      '# FAQ\n\nWi-Fi is free.',
    );
  });

  it('rejects a file with no readable text', async () => {
    await expect(extractText(Buffer.from('  \n  '), 'text')).rejects.toBeInstanceOf(ApiError);
  });

  it('rejects bytes that are not a PDF with a readable message', async () => {
    await expect(extractText(Buffer.from('not a pdf'), 'pdf')).rejects.toThrow(/Could not read/);
  });
});
