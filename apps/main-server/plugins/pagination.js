'use strict';

const fp = require('fastify-plugin');
const { z } = require('zod');
const config = require('config');

const paginationSchema = z.object({
  default: z.number().positive(),
  max: z.number().positive(),
  max1000: z.number().positive(),
});

const pagination = paginationSchema.parse(config.get('paginate')); // This throws if the config isn't correctly formed
if (pagination.max < pagination.default) {
  throw new Error('paginate max value cannot be less than the default value');
}

module.exports = fp(async function (fastify, opts) {
  // fastify.decorate('pagination', () => structuredClone(pagination));
  fastify.decorate('pagination', Object.freeze(pagination));
});
