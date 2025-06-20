'use strict';

const fp = require('fastify-plugin');
const fastifyOracleDB = require('fastify-oracledb');
const config = require('config');
const { z } = require('zod');

// Define the config schema for the plugin
const pluginSchema = z.object({
  connection: z.object({
    user: z.string(),
    password: z.string(),
    connectString: z.string(),
  }),
  pool: z.object({
    min: z.coerce.number().nonnegative(), //  OS.cpus().length
    max: z.coerce.number().positive(), //  OS.cpus().length * 2
  }),
  connTimeout: z.coerce.number().nonnegative(),
  ldLibraryPath: z.string(),
  errorOnConcurrentExecute: z.coerce.boolean(),
  createPoolTimeout: z.coerce
    .number()
    .nonnegative()
    .describe(
      'Time to wait for the pool to be created and to test the connection if enabled.  Note: This must be lower than the fastify pluginTimeout value or you will get a plugin failure error.'
    ),
  getConnectionTimeout: z.coerce
    .number()
    .nonnegative()
    .describe(
      'Time to wait to get a database connection from the pool.  Note: This must be lower than the fastify pluginTimeout value or you will get a plugin failure error.  It should be lower than createPoolTimeout'
    ),
});
const configSettings = pluginSchema.parse(config.get('oracledb')); // This throws if the config isn't correct

/**
 *
 * @param {string} encodedStr base64 encoded string
 * @returns base64 decoded utf8 string
 */
function base64ToString(encodedStr) {
  if (encodedStr) {
    const decodedStr = new Buffer.from(encodedStr, 'base64').toString('utf8');
    for (let i = 0; i < decodedStr.length; i++) {
      // If decoded string does not contain valid ASCII characters, then return original value
      if (decodedStr.charCodeAt(i) < 32 || decodedStr.charCodeAt(i) > 127) {
        return encodedStr;
      }
    }
    return decodedStr;
  } else {
    return encodedStr;
  }
}

module.exports = fp(async function (fastify, opts) {
  fastify.register(fastifyOracleDB, {
    pool: {
      // https://node-oracledb.readthedocs.io/en/latest/api_manual/pool.html#pool-properties
      // https://github.com/oracle/node-oracledb/blob/33331413/doc/api.md#createpool
      user: base64ToString(configSettings.connection.user),
      password: base64ToString(configSettings.connection.password),
      connectString: configSettings.connection.connectString,
      enableStatistics: true,
      homogeneous: true,
      poolAlias: 'default',
      poolIncrement: 1,
      poolMax: configSettings.pool.max,
      poolMin: configSettings.pool.min,
      poolPingInterval: 60,
      poolTimeout: 60,
      queueMax: 500,
      queueTimeout: 60000,
      stmtCacheSize: 30,
    },
    // https://github.com/oracle/node-oracledb/issues/1567
    thick: true,
    libDir: configSettings.ldLibraryPath,
    errorOnConcurrentExecute: configSettings.errorOnConcurrentExecute,
    autoCommit: true,
    fetchAsString: ['CLOB', 'DATE'],
    fetchAsBuffer: ['BLOB'],
    testConnection: true,
    outFormat: 'OBJECT',
    createPoolTimeout: configSettings.createPoolTimeout,
    getConnectionTimeout: configSettings.getConnectionTimeout,
  });
});
