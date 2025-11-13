'use strict';
const { log } = require('console');
const { StatusCodes } = require('http-status-codes');

module.exports = async function (fastify, opts) {
  fastify.get('/:StaffID', async function (request, reply) {
    const { StaffID } = request.params;
    console.log(StaffID);

    const userSQL = `
    DECLARE @StaffID int = ${StaffID};
DECLARE @caseWorkerTypeID int = (SELECT CaseWorkerTypeId FROM dbo.[User] Where UserID =@StaffID);

    SELECT [UserID]
     ,[UserName]
     ,[FirstName]
     ,[MiddleName]
     ,[LastName]
     ,[IsActive]
 FROM [PATSWebV2].[dbo].[User]
 WHERE IsActive = 1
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
