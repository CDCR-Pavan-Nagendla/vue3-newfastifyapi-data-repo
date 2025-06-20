'use strict';
const { StatusCodes } = require('http-status-codes');

module.exports = async function (fastify, opts) {
  // Get single  record
  //==============================================================================================================
  fastify.get('/:cdcrNumber', async function (request, reply) {
    const cdcrNumber = request.params.cdcrNumber;
    console.log(cdcrNumber);

    const whereClause = {
      CDCRNum: cdcrNumber,
    };

    try {
      const result = await fastify.mssqlClient.models.Episode.findAll({
        attributes: [
          ['EpisodeId', 'EpisodeId'],
          ['CDCRNum', 'CDCRNum'],
          ['ReferralDate', 'ReferralDate'],
          ['FileDate', 'FileDate'],
        ],
        where: whereClause,
      });
      return result;
    } catch (err) {
      request.log.error(err);
      return reply.status(StatusCodes.BAD_REQUEST).send({ message: err.message });
    }
  });
};
