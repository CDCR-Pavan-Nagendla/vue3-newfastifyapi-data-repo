'use strict';
const { log } = require('console');
const { StatusCodes } = require('http-status-codes');

module.exports = async function (fastify, opts) {
  console.log('hellooo');
  fastify.get('/:cdcrNumber', async function (request, reply) {
    const cdcrNumber = String(request.params.cdcrNumber || '').trim();

    if (!cdcrNumber) {
      return reply.status(StatusCodes.BAD_REQUEST).send({ error: 'cdcrnumber is required' });
    }

    const SQL = `
    SET NOCOUNT ON;
    DECLARE @OffenderID INT = NULL;
    DECLARE @CDCRNum VARCHAR(20) = 'AU2444';

    WITH TargetEpisodes AS (
    SELECT DISTINCT e.EpisodeID
    FROM dbo.Episode e
    INNER JOIN dbo.ClientEpisode ce ON ce.EpisodeID = e.EpisodeID
    INNER JOIN dbo.Offender o ON o.OffenderID = e.OffenderID
    WHERE (@OffenderID IS NOT NULL AND o.OffenderID = @OffenderID)
    OR (@OffenderID IS NULL AND e.CDCRNum = @CDCRNum)
    )
    SELECT
    CONVERT (date, s.DateAction) AS [Date],
    sw.Name AS [Social Wkr],
    psy.Name AS[Psychiatry],
    psyc.Name AS [Psycology],
    s.EpisodeID,
    s.ActionStatus,
    s.ActionBy
    FROM dbo.StaffAssignment s

    INNER JOIN TargetEpisodes te ON te.EpisodeID = s.EpisodeID
    CROSS APPLY dbo.fn_GetAsstUserName(ISNULL(s.SocialWorkerUserId, 0)) sw
    CROSS APPLY dbo.fn_GetAsstUserName(ISNULL(s.PsychiatristUserId, 0)) psy
    CROSS APPLY dbo.fn_GetAsstUserName(ISNULL(s.PsychologistUserId, 0)) psyc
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

  // // Get single  record
  // //==============================================================================================================
  // fastify.get('/:cdcrNumber', async function (request, reply) {
  //   const cdcrNumber = request.params.cdcrNumber;
  //   console.log(cdcrNumber);

  //   const whereClause = {
  //     CDCRNum: cdcrNumber,
  //   };

  //   try {
  //     const result = await fastify.mssqlClient.models.Episode.findAll({
  //       attributes: [
  //         ['EpisodeId', 'EpisodeId'],
  //         ['CDCRNum', 'CDCRNum'],
  //         ['ReferralDate', 'ReferralDate'],
  //         ['FileDate', 'FileDate'],
  //       ],
  //       where: whereClause,
  //     });
  //     return result;
  //   } catch (err) {
  //     request.log.error(err);
  //     return reply.status(StatusCodes.BAD_REQUEST).send({ message: err.message });
  //   }
  // });
};
