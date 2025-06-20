'use strict';

const config = require('config');
const { z } = require('zod');

const configSchema = z.object({
  namespace: z.string(),
  podID: z.string(),
  podIP: z.string(),
  hostIP: z.string(),
  nodeName: z.string(),
  podName: z.string(),
  cluster: z.string(),
});
const configSettings = configSchema.parse(config.get('runtimeInfo')); // This throws if the config isn't correctly formed

const fastifyLoggerConfig = {
  /*  DEVELOPMENT LOGGER SETTINGS  */
  development: {
    level: 'debug',
    transport: {
      target: 'pino-pretty',
      options: {
        // translateTime: 'HH:MM:ss Z',
        // ignore: 'pid,hostname',
      },
    },
    // redact: ['req.headers.authorization'],
    serializers: {
      // @ts-ignore
      req(request) {
        return {
          method: request.method,
          url: request.url,
          // headers: request.headers,
          // hostname: request.hostname,
          // remoteAddress: request.ip,
          // remotePort: request.socket.remotePort,
        };
      },
      // @ts-ignore
      res(reply) {
        return {
          statusCode: reply.statusCode, // The default
          // headers: typeof reply.getHeaders === 'function' ? reply.getHeaders() : {},
        };
      },
    },
  },

  /*  PRODUCTION LOGGER SETTINGS  */
  production: {
    level: 'info',
    // @ts-ignore
    mixin(_context, level) {
      return {
        namespace: configSettings.namespace,
        pod_id: configSettings.podID,
        pod_ip: configSettings.podIP,
        host_ip: configSettings.hostIP,
        nodename: configSettings.nodeName,
        podname: configSettings.podName,
        cluster: configSettings.cluster,
      };
    },
  },

  /*  TEST LOGGER SETTINGS  */
  test: false,
};
module.exports = {
  fastifyLoggerConfig,
};
