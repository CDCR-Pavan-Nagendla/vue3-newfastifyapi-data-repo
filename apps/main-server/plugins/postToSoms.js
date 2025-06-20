'use strict';

const config = require('config');
const fp = require('fastify-plugin');

/**
 * This plugins adds the ability to call soms APIs
 *
 */
module.exports = fp(async function (fastify, opts) {
  opts.soms = await config.get('externalServices').soms;
  fastify.register(require('@cdcr/fastify-call-soms'), opts);
});
