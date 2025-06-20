'use strict';
const { StatusCodes } = require('http-status-codes');
const { calcEtagandUpdateHeaders } = require('simple-etag');
const { getSchemaDef } = require('./schemas.js');
const { replaceKeyValue } = require('./helpers.js');
const { formatLogMessage } = require('../../../lib/helpers.js');

module.exports = async function (fastify, opts) {
  fastify.get('/:cdcrNumber', getSchemaDef, async function (request, reply) {
    const { limit = fastify.pagination.max1000, skip = 0 } = request.query;
    const pageLimit = Math.min(fastify.pagination.max1000, limit);
    const pageSkip = skip;
    const { cdcrNumber } = request.params;

    const formattedResp = {
      total: 0,
      limit: pageLimit,
      skip: pageSkip,
      data: [],
    };

    const SQL = `
      Select
          ip.offenderId as "pid",
          ip.adcNumber as "cdcrNumber",
          ip.inmateFirstName as "firstName",
          ip.inmateLastName as "lastName",
          ip.inmateMiddleName as "middleName"
      from inmateProfile ip
        inner join otherAgencyId o on o.offenderId = ip.offenderId
      where o.otherIdNum = :cdcrNumber
      `;

    let connection;
    let results;
    try {
      connection = await fastify.oracle.getConnection();

      results = await connection.execute(SQL, { cdcrNumber: { val: cdcrNumber } });
    } catch (error) {
      request.log.error(formatLogMessage(request, reply, error), 'api log');
      return reply.status(StatusCodes.BAD_REQUEST).send({ message: error.message });
    } finally {
      if (connection) await connection.close();
    }
    formattedResp.total = results.rows.length;
    // Paginate the results in JavaScript / rather than doing a double database select
    formattedResp.data = results.rows.slice(pageSkip, pageLimit + skip);

    const start_time = process.hrtime();
    // Fix dates.
    const retdata = replaceKeyValue(formattedResp, '1000-01-01', null);

    request.log.debug(formatLogMessage(request, reply), 'api log');

    const maxAge = fastify.appconfig.get('cacheControl.clientprofile.maxAge');
    const returnCode = calcEtagandUpdateHeaders(request, reply, retdata, maxAge, new Date());
    if (returnCode === StatusCodes.NOT_MODIFIED) {
      return reply.code(StatusCodes.NOT_MODIFIED).send('Reply not modified since last request');
    } else {
      return retdata;
    }
  });
};
