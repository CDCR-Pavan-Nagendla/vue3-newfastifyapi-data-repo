'use strict';
const fp = require('fastify-plugin');
const jose = require('jose');

// @ts-ignore
async function plugin(fastify, options) {
  // @ts-ignore
  const { url, noAuthRoutes, ...opts } = options;
  // @ts-ignore
  const routesExemptFromAuth = [];
  if (!url) {
    throw new Error('url is required');
  }
  if (noAuthRoutes) {
    if (typeof noAuthRoutes === 'string') {
      routesExemptFromAuth.push(noAuthRoutes);
    } else if (typeof noAuthRoutes === 'object' && Array.isArray(noAuthRoutes)) {
      routesExemptFromAuth.push(...noAuthRoutes);
    } else {
      throw new Error('noAuthRoutes must be a string or an array of strings');
    }
  }

  const jwksurl = new URL(url);
  const jwks = await jose.createRemoteJWKSet(jwksurl);

  // @ts-ignore
  function extractTokenFromHeader(req) {
    const [type, token] = req.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }

  fastify.decorateRequest('authPayload');

  // @ts-ignore
  fastify.addHook('preHandler', (request, reply, done) => {
    const token = extractTokenFromHeader(request);
    if (!token) {
      const routeParts = request.routeOptions.url.split(':');
      const lastChar = routeParts[0].trim().charAt(routeParts[0].length - 1);
      const routeToCheck = lastChar === '/' ? routeParts[0].slice(0, -1) : routeParts[0];
      // @ts-ignore
      if (routesExemptFromAuth.length && routesExemptFromAuth.includes(routeToCheck)) {
        request.log.trace(`Authentication skipped for route ${request.routeOptions.url}`);
        return done();
      } else {
        const message = `Access token is missing or malformed for route ${request.routeOptions.url}`;
        request.log.debug('fastify-jwks-jwt-verify: ' + message);
        return reply.status(401).send({ message: message });
      }
    }

    jose
      .jwtVerify(token, jwks)
      .then(({ payload }) => {
        request.authPayload = payload;
        const apiPayload = {
          ...payload,
          method: request.routeOptions.method,
          url: request.routeOptions.url,
        };
        request.log.debug(apiPayload, 'jwt payload');
        return done();
      })
      .catch((e) => {
        console.log('jwks error', e);
        request.log.warn('Unable to verify jwt token ', e);
        return reply.status(401).send({ message: 'Malformed access token' });
      });
  });
}

module.exports = fp(plugin, {
  fastify: '5.x',
  name: 'fastify-jwks-jwt-verify',
});
