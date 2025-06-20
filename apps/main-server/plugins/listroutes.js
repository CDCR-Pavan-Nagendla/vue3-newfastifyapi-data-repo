const fp = require('fastify-plugin');

/**
 * This plugins prints out all the registered routes
 *
 * @see https://github.com/chuongtrh/fastify-list-routes
 */
module.exports = fp(async (fastify) => {
  const routeOptions = [];

  fastify.addHook('onRoute', (routeOption) => {
    routeOptions.push(routeOption);
  });

  fastify.addHook('onReady', (done) => {
    routeOptions.sort((a, b) => {
      return a.url.localeCompare(b.url);
    });

    fastify.log.debug('Available routes:');
    for (const routeOption of routeOptions) {
      const { method, url } = routeOption;
      if (method === 'HEAD') continue;
      fastify.log.debug(`${typeof method === 'string' ? [method] : method} => ${url}`);
    }
    done();
  });
});
