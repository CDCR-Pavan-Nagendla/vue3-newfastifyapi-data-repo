// 'use strict';

const fp = require('fastify-plugin');
const config = require('config');

module.exports = fp(async function (fastify, opts) {
  // Flush data on startup
  const REDISDROPDOWNLISTSKEY = 'app_name.key.v1';
  const ttl = 60 * 60 * 12; // 12 hours in seconds
  const redisData = JSON.stringify({
    dropdownData: {
      empty: 'empty',
    },
  });
  console.log(redisData);
  fastify.redis.set(REDISDROPDOWNLISTSKEY, redisData, 'EX', ttl);

  fastify.decorate('appconfig', config);
});
