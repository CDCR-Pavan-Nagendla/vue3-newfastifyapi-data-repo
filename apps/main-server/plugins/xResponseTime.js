// const fp = require('fastify-plugin');

// /**
//  * This plugins prints out all the registered routes
//  *
//  * @see https://github.com/chuongtrh/fastify-list-routes
//  */
// module.exports = fp(async (fastify) => {
//   fastify.addHook('onSend', function (req, reply, payload, done) {
//     try {
//       const responseTime = Number(reply.getResponseTime());
//       const duration = responseTime.toFixed(3) + 'ms';
//       reply.header('X-Response-Time', duration);
//     } catch (e) {
//       fastify.log.error(e);
//     }
//     done();
//   });
// });
