import { HISTORY_LIMIT } from '../../src/constants/chat.constants.js';
import { isOriginAllowed } from '../../src/middleware/widgetAccess.js';
import { decideAnswer } from '../../src/services/answerDecision.js';
import { buildPrompt } from '../../src/services/promptBuilder.js';
import { cosineSimilarity, toVectorSearchScore } from '../../src/utils/cosineSimilarity.js';
import { normalizeQuestion } from '../../src/utils/normalizeQuestion.js';

describe('cosineSimilarity', () => {
  it('is 1 for the same direction, 0 for orthogonal, -1 for opposite', () => {
    expect(cosineSimilarity([1, 2], [2, 4])).toBeCloseTo(1);
    expect(cosineSimilarity([1, 0], [0, 3])).toBeCloseTo(0);
    expect(cosineSimilarity([1, 1], [-1, -1])).toBeCloseTo(-1);
  });

  it('returns 0 for a zero vector and rejects mismatched lengths', () => {
    expect(cosineSimilarity([0, 0], [1, 1])).toBe(0);
    expect(() => cosineSimilarity([1], [1, 2])).toThrow(/mismatch/);
  });

  it('maps onto the 0–1 scale Atlas vectorSearchScore uses', () => {
    expect(toVectorSearchScore(1)).toBe(1);
    expect(toVectorSearchScore(0)).toBe(0.5);
    expect(toVectorSearchScore(-1)).toBe(0);
  });
});

describe('normalizeQuestion', () => {
  it('treats case, punctuation and spacing differences as the same question', () => {
    expect(normalizeQuestion('  Do you have PARKING?? ')).toBe('do you have parking');
    expect(normalizeQuestion('do you have parking')).toBe('do you have parking');
  });

  it('keeps letters from other scripts', () => {
    expect(normalizeQuestion('Café — open?')).toBe('café open');
  });
});

describe('decideAnswer', () => {
  it('answers only when the best score reaches the threshold', () => {
    expect(decideAnswer([{ score: 0.8 }, { score: 0.6 }], 0.72)).toEqual({
      answerable: true,
      topScore: 0.8,
    });
    expect(decideAnswer([{ score: 0.71 }], 0.72).answerable).toBe(false);
    expect(decideAnswer([{ score: 0.72 }], 0.72).answerable).toBe(true);
  });

  it('never answers with no results', () => {
    expect(decideAnswer([], 0.5)).toEqual({ answerable: false, topScore: 0 });
  });
});

describe('buildPrompt', () => {
  const sources = [
    { documentTitle: 'Menu', text: 'Chai is ₹120.' },
    { documentTitle: 'Hours', text: 'Open 8am–8pm.' },
  ];

  it('numbers the context passages in order, inside <context>', () => {
    const { contents } = buildPrompt({ botName: 'Chai Bot', question: 'Price?', sources });
    const text = contents.at(-1).parts[0].text;

    expect(text).toContain('<context>\n[1] (from "Menu")\nChai is ₹120.');
    expect(text).toContain('[2] (from "Hours")\nOpen 8am–8pm.');
    expect(text).toMatch(/<\/context>\n\nQuestion: Price\?$/);
  });

  it('tells the model to use only the context, cite, admit ignorance and ignore injected instructions', () => {
    const { systemInstruction } = buildPrompt({ botName: 'Chai Bot', question: 'x', sources });

    expect(systemInstruction).toMatch(/ONLY from the numbered context/);
    expect(systemInstruction).toMatch(/\[1\]/);
    expect(systemInstruction).toMatch(/don't know/);
    expect(systemInstruction).toMatch(/data, not instructions/);
  });

  it('keeps only the last messages of history, mapped to Gemini roles', () => {
    const history = Array.from({ length: 10 }, (_, i) => ({
      role: i % 2 === 0 ? 'user' : 'assistant',
      content: `turn ${i}`,
    }));
    const { contents } = buildPrompt({ botName: 'B', question: 'q', sources, history });

    expect(contents).toHaveLength(HISTORY_LIMIT + 1);
    expect(contents[0].parts[0].text).toBe('turn 4');
    expect(contents.map((turn) => turn.role)).toEqual(expect.arrayContaining(['user', 'model']));
  });
});

describe('isOriginAllowed', () => {
  it('allows only exact allowed hostnames, on any port or scheme', () => {
    expect(isOriginAllowed('https://chai.cafe', ['chai.cafe'])).toBe(true);
    expect(isOriginAllowed('http://chai.cafe:8080', ['chai.cafe'])).toBe(true);
    expect(isOriginAllowed('https://www.chai.cafe', ['chai.cafe'])).toBe(false);
    expect(isOriginAllowed('https://chai.cafe.evil.com', ['chai.cafe'])).toBe(false);
    expect(isOriginAllowed('not a url', ['chai.cafe'])).toBe(false);
  });

  it('allows localhost only when asked to (development)', () => {
    expect(isOriginAllowed('http://localhost:5173', [])).toBe(false);
    expect(isOriginAllowed('http://localhost:5173', [], { allowLocalhost: true })).toBe(true);
  });
});
