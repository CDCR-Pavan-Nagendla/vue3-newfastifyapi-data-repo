const { z } = require('zod');
const { zodToJsonSchema } = require('zod-to-json-schema');

// https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/#validation-and-serialization

/** GET Schemas */
const paramsSchema = z.object({
  cdcrNumber: z.string().min(6).max(12).optional(),
});

const querySchema = z.object({
  skip: z.optional(z.coerce.number().nonnegative().default(0)),
  limit: z.optional(z.coerce.number().nonnegative()),
});

const getSchemaDef = {
  schema: {
    params: zodToJsonSchema(paramsSchema),
    query: zodToJsonSchema(querySchema),
  },
};

module.exports = {
  paramsSchema,
  querySchema,
  getSchemaDef,
};
