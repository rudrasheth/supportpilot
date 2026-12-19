/**
 * Shapes every document sent over the API: `_id` → `id`, no `__v`, and any path declared with
 * `private: true` removed. Marking a field private once in the schema is safer than remembering to
 * strip it in every controller.
 */
export function toJSONPlugin(schema) {
  const privatePaths = Object.entries(schema.paths)
    .filter(([, schemaType]) => schemaType.options?.private)
    .map(([path]) => path);

  schema.set('toJSON', {
    transform(_doc, ret) {
      ret.id = ret._id?.toString();
      delete ret._id;
      delete ret.__v;
      for (const path of privatePaths) delete ret[path];
      return ret;
    },
  });
}
