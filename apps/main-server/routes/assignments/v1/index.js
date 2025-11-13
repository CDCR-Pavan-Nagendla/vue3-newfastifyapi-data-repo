'use strict';
const { log } = require('console');
const { StatusCodes } = require('http-status-codes');
const { now } = require('sequelize/lib/utils');

module.exports = async function (fastify, opts) {
  fastify.post('/new', async function (request, reply) {
    const { body } = request;

    const date = new Date();
    const pad = (n) => (n < 10 ? '0' + n : n);
    const formattedDate =
      date.getFullYear() +
      '-' +
      pad(date.getMonth() + 1) +
      '-' +
      pad(date.getDate()) +
      ' ' +
      pad(date.getHours()) +
      ':' +
      pad(date.getMinutes()) +
      ':' +
      pad(date.getSeconds());

    const payload = {
      EpisodeID: 17,
      SocialWorkerUserId: 52,
      CaseManagerUserId: 0,
      PsychiatristUserId: 0,
      PsychologistUserId: 0,
      ActionStatus: 1,
      ActionBy: 1428,
      DateAction: formattedDate,
    };

    const SQLA = `
    INSERT INTO [dbo].[StaffAssignment]
           ([EpisodeID]
           ,[SocialWorkerUserId]
           ,[CaseManagerUserId]
           ,[PsychiatristUserId]
           ,[PsychologistUserId]
           ,[ActionStatus]
           ,[ActionBy]
           ,[DateAction])
    VALUES
           (${payload.EpisodeID}
           ,${payload.SocialWorkerUserId}
           ,${payload.CaseManagerUserId}
           ,${payload.PsychiatristUserId}
           ,${payload.PsychologistUserId}
           ,${payload.ActionStatus}
           ,${payload.ActionBy}
           ,'${payload.DateAction}')`;
    // const user = await fastify.mssqlClient.models.StaffAssignment.create(payload);

    const user = await fastify.mssqlClient.clientMssql.query(SQLA);

    console.log('usee', user);

    return reply.send({ data: user });
  });

  fastify.get('/:cdcrNumber', async function (request, reply) {
    const cdcrNumber = String(request.params.cdcrNumber || '').trim();

    if (!cdcrNumber) {
      return reply.status(StatusCodes.BAD_REQUEST).send({ error: 'cdcrnumber is required' });
    }

    const SQL = `
     EXEC [dbo].[spGetStaffAssignmentList]
    @EpisodeId int = 0,
  @LocationId int = 0,
  @StaffID int = 0
    `;

    try {
      // Call the stored procedure with parameter
      const results = await fastify.mssqlClient.clientMssql.query(SQL);

      // results is usually an array of rows depending on DB
      return reply.send({ data: results });
    } catch (err) {
      console.error(err);
      fastify.log.error(err);
      return reply.status(500).send({ error: 'Failed to call stored procedure' });
    }
  });
};
