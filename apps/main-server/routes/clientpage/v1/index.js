'use strict';
const { StatusCodes } = require('http-status-codes');

module.exports = async function (fastify, opts) {
  fastify.get('/:cdcrNumber', async function (request, reply) {
    const EpisodeID = parseInt(request.params.cdcrNumber);
    console.log(EpisodeID);

    try {
      // Call the stored procedure with parameter
      const results = await fastify.mssqlClient.clientMssql.query(
        'EXEC spGetEpisodeSummary @EpisodeID=:EpisodeID', // named parameter binding
        {
          replacements: { EpisodeID },
          type: fastify.mssqlClient.clientMssql.QueryTypes.RAW,
        }
      );

      // results is usually an array of rows depending on DB
      return reply.send({ data: results });
    } catch (err) {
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
