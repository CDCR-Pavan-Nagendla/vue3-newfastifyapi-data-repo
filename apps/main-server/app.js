'use strict';

const path = require('path');
const AutoLoad = require('@fastify/autoload');
const multipart = require('@fastify/multipart');
const fastifyStatic = require('@fastify/static');
const fastifyRedis = require('@fastify/redis');
const fastifyCall = require('fastify-call');
const fastifyOfetch = require('fastify-ofetch');
const fastifyMongoDb = require('@fastify/mongodb');
const fastifyJwksJwtVerify = require('fastify-jwks-jwt-verify');
const config = require('config');
const { z } = require('zod');
const { FastifySSEPlugin } = require('fastify-sse-v2');

/** Define the shape of the Keycloak JWKS config object */
const jwksSchema = z.object({
  url: z.string().min(2),
  // realm: z.string().min(1),
  noAuthRoutes: z.optional(z.union([z.array(z.string()), z.string()])),
});
const jwksInfo = jwksSchema.parse(config.get('keycloak')); // throws if not configured properly

/* define the shape of redis config object */
const redisConfigSchema = z.object({
  host: z.string().min(2),
  port: z.optional(z.coerce.number().nonnegative()),
  password: z.optional(z.string()),
  db: z.optional(z.coerce.number().nonnegative()),
});
const redisConfig = redisConfigSchema.parse(config.get('redis')); // throws if not configured properly

/* define the shape of mongodb config object */
const mongoConfigSchema = z.object({
  host: z.string().min(2),
  port: z.optional(z.coerce.number().nonnegative()),
  protocol: z.optional(z.string()),
  username: z.optional(z.string()),
  password: z.optional(z.string()),
  database: z.string().min(1),
  connectTimeoutMS: z.optional(z.coerce.number().nonnegative()),
  forceClose: z.coerce.boolean(),
  options: z.optional(z.string()),
});
const mongoConfig = mongoConfigSchema.parse(config.get('mongodb')); // throws if not configured properly
function mongoURL(config) {
  config = config || {};
  const credentials = config.username || config.password ? `${config.username}:${config.password}@` : '';
  // const hostAndPort = config.port ? `${config.host}:${config.port}` : config.host;
  const host = config.host;
  const databaseAndOptions = config.options ? `${config.database}${config.options}` : config.database;

  let URL;
  if (process.env.NODE_ENV === 'production') {
    if (config.protocol) {
      URL = `mongodb${config.protocol}://${credentials}${host}/${databaseAndOptions}&connectTimeoutMS=10000`;
    } else {
      URL = `mongodb://${credentials}${host}/${databaseAndOptions}?connectTimeoutMS=10000&directConnection=true`;
    }
  } else {
    URL = `mongodb://${credentials}${host}:${config.port}/${databaseAndOptions}`;
  }

  return URL;
}
const mongodbUrl = mongoURL(mongoConfig);

// Pass --options via CLI arguments in command to enable these options.
module.exports.options = {};

module.exports = async function (fastify, opts) {
  // Place here your custom code!
  fastify.register(multipart);
  fastify.register(fastifyStatic, {
    root: path.join(__dirname, 'images'),
    prefix: '/images/', // optional: default '/'
    wildcard: false,
    constraints: {}, // optional: default {}
    cacheControl: true,
    maxAge: '5m',
    // constraints: { host: 'example.com' } // optional: default {}
    // prefixAvoidTrailingSlash: true,
  });

  fastify.register(fastifyCall);
  fastify.register(fastifyOfetch);

  const jwksConfig = {
    // url: `${jwksInfo.url}/realms/${jwksInfo.realm}/protocol/openid-connect/certs`,
    url: `${jwksInfo.url}`,
    noAuthRoutes: jwksInfo.noAuthRoutes,
  };
  fastify.log.info(jwksConfig, 'keycloak jwks config');
  fastify.register(fastifyJwksJwtVerify, jwksConfig);

  fastify.log.trace(redisConfig, 'redis config');
  fastify.register(fastifyRedis, redisConfig);

  fastify.log.trace(mongodbUrl, 'mongodb URL');
  fastify.register(fastifyMongoDb, {
    // force to close the mongodb connection when app stopped
    // the default value is false
    forceClose: mongoConfig.forceClose,
    connectTimeoutMS: mongoConfig.connectTimeoutMS,
    url: mongodbUrl,
  });

  fastify.register(FastifySSEPlugin);

  // Do not touch the following lines

  // This loads all plugins defined in plugins
  // those should be support plugins that are reused
  // through your application
  fastify.register(AutoLoad, {
    dir: path.join(__dirname, 'plugins'),
    options: Object.assign({}, opts),
  });

  // This loads all plugins defined in routes
  // define your routes in one of these
  fastify.register(AutoLoad, {
    dir: path.join(__dirname, 'routes'),
    options: Object.assign({}, opts),
  });
};
