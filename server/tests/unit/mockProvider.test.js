import { createMockProvider, embedText } from '../../src/services/llm/mock.provider.js';

const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);

describe('mock LLM provider', () => {
  it('is deterministic and returns unit vectors of the configured size', async () => {
    const provider = createMockProvider({ EMBEDDING_DIM: 64 });
    const [first, second] = await provider.embedTexts(['opening hours', 'opening hours']);

    expect(first).toHaveLength(64);
    expect(first).toEqual(second);
    expect(dot(first, first)).toBeCloseTo(1);
  });

  it('scores texts sharing words higher than unrelated ones', () => {
    const question = embedText('What are your opening hours on Sunday?', 256);
    const related = embedText('Opening hours: Sunday 10am to 4pm.', 256);
    const unrelated = embedText('Our chai is brewed with cardamom.', 256);

    expect(dot(question, related)).toBeGreaterThan(dot(question, unrelated));
  });
});
