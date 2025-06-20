'use strict';

const config = require('config');
const configureServiceBindings = require('@cdcr/config-service-bindings');
const { z } = require('zod');

configureServiceBindings();

// Define the config schema for the app
const appSchema = z.object({
  port: z.coerce.number().positive(),
  closeWithGraceDelay: z.coerce.number().positive(),
  logLevel: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal', 'silent']),
  bodyLimit: z.coerce.number().positive().describe('Max body size in bytes.  Ex. 1048576,  = 1 MiB'),
  pluginTimeout: z.coerce
    .number()
    .positive()
    .describe('ms to wait for any plugin to load before exiting. default value is 10 seconds'),
  requestTimeout: z.coerce.number().positive().describe('Global max timeout in ms for any service'),
});
const configSettings = appSchema.parse(config.get('app')); // This throws if the config isn't correct

// Require the framework
// @ts-ignore
const Fastify = require('fastify');

// Require library to exit fastify process, gracefully (if possible)
// @ts-ignore
const closeWithGrace = require('close-with-grace');

// Load the logger configs
// @ts-ignore
const { fastifyLoggerConfig } = require('fastify-logger-config');
// @ts-ignore
const loggerSettings = fastifyLoggerConfig[process.env.NODE_ENV || 'development'];
if (loggerSettings) loggerSettings.level = configSettings.logLevel;

/**
 * Creates the Fastify server and starts it.  This function doesn't return
 * @param {object} appService Must pass the app service from require('./app.js')
 * @returns the Fastify app instance
 */
function createFastifyServer(appService) {
  if (!appService) {
    console.error('App Service instance is required ');
    process.exit(1);
  }
  // Instantiate Fastify with some config
  const app = Fastify({
    logger: loggerSettings,
    bodyLimit: configSettings.bodyLimit,
    pluginTimeout: configSettings.pluginTimeout,
    requestTimeout: configSettings.requestTimeout,
  });

  // Register your application as a normal plugin.
  // const appService = require('./app.js');
  // @ts-ignore
  app.register(appService);

  // delay is the number of milliseconds for the graceful close to finish
  const closeListeners = closeWithGrace(
    { delay: configSettings.closeWithGraceDelay },
    // @ts-ignore
    async function ({ signal, err, manual }) {
      app.log.info('server shutting down from closeWithGrace');
      if (err) {
        app.log.error(err);
      }
      await app.close();
      app.log.info('server shutdown complete');
      app.log.flush();
    }
  );

  // @ts-ignore
  app.addHook('onClose', (instance, done) => {
    closeListeners.uninstall();
    done();
  });

  // for Node < v15, handle the unhandled rejection
  process.on('unhandledRejection', function (err) {
    app.log.error(err);
    app.log.flush();
    process.exit(1);
  });

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      app.log.info(`server exiting from signal ${signal}`);
      // @ts-ignore
      app.close().then((err) => {
        if (err) app.log.error(err);
        app.log.flush();
        process.exitCode = err ? 1 : 0;
      });
    });
  }

  // Start listening.
  // @ts-ignore
  app.listen({ host: '0.0.0.0', port: configSettings.port }, (err) => {
    if (err) {
      app.log.error(err);
      app.log.flush();
      process.exit(1);
    }
  });
  return app;
}

module.exports = {
  createFastifyServer,
};
