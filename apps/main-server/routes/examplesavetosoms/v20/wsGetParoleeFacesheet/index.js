'use strict';

const somsModule = 'puma';
const fullServiceName = __dirname.replaceAll('\\', '/').split('/');
const serviceVersion = fullServiceName[fullServiceName.length - 2];
const serviceName = fullServiceName[fullServiceName.length - 1];

module.exports = async function (fastify, opts) {
  fastify.get('/', async function (request, reply) {
    const uri = `${somsModule}/${serviceVersion}/${serviceName}`;
    const data = await fastify.somsGet(request, reply, uri);
    return data;
  });
};
