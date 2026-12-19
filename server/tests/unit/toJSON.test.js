import mongoose from 'mongoose';
import { toJSONPlugin } from '../../src/models/plugins/toJSON.js';

// Exercises the transform directly rather than compiling a model, which needs no database.
function serialise(schema, raw) {
  schema.plugin(toJSONPlugin);
  return schema.get('toJSON').transform(null, { ...raw });
}

describe('toJSONPlugin', () => {
  const schema = () =>
    new mongoose.Schema({
      email: String,
      passwordHash: { type: String, private: true },
    });

  it('renames _id to a string id and drops __v', () => {
    const _id = new mongoose.Types.ObjectId();
    const json = serialise(schema(), { _id, __v: 0, email: 'a@b.co' });

    expect(json).toEqual({ id: _id.toString(), email: 'a@b.co' });
  });

  it('never serialises fields marked private', () => {
    const json = serialise(schema(), {
      _id: new mongoose.Types.ObjectId(),
      passwordHash: '$2b$12$secret',
    });

    expect(json).not.toHaveProperty('passwordHash');
  });
});
