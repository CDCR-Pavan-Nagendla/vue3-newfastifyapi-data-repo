// @ts-nocheck
'use strict';
const fp = require('fastify-plugin');
const { ofetch } = require('ofetch');

// @ts-ignore
async function plugin(fastify, opts) {
  const apiFetch = ofetch.create({
    async onRequest({ request, options }) {
      // @ts-ignore
      fastify.log.trace({
        message: 'ofetch onRequest',
        method: options.method,
        request: request,
        query: options.query,
        headers: options.headers,
      });
    },
    async onRequestError({ request, options, error }) {
      // Log error
      fastify.log.warn({
        message: 'ofetch onRequestError',
        method: options.method,
        request: request,
        error: error,
      });
    },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    async onResponse({ request, response, options }) {
      // Log response
      // @ts-ignore
      fastify.log.trace({
        message: 'ofetch onResponse',
        method: options.method,
        request: request,
        status: response.status,
        body: response.body,
      });
    },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    async onResponseError({ request, response, options }) {
      // Log error
      // @ts-ignore
      fastify.log.warn({
        message: 'ofetch onResponseError',
        method: options.method,
        request: request,
        status: response.status,
        body: response.body,
      });
    },
  });
  fastify.decorate('ofetch', apiFetch);
}

module.exports = fp(plugin, {
  fastify: '5.x',
  name: 'fastify-ofetch',
});
