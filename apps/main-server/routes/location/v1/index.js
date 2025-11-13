'use strict';
const { log } = require('console');
const { StatusCodes } = require('http-status-codes');

module.exports = async function (fastify, opts) {
  fastify.get('/:LocationID', async function (request, reply) {
    const { LocationID } = request.params;
    console.log(LocationID);

    const userSQL = `
    SELECT DISTINCT
  [ComplexID],
  [ComplexDesc]
FROM [PATSWebV2].[dbo].[tlkpLocation]
WHERE Disabled = 0 OR Disabled IS NULL
`;

    try {
      // Call the stored procedure with parameter
      const results = await fastify.mssqlClient.clientMssql.query(userSQL);
      return reply.send({ data: results });
    } catch (err) {
      fastify.log.error(err);
      return reply.status(500).send({ error: 'Failed to call stored procedure' });
    }
  });
};
