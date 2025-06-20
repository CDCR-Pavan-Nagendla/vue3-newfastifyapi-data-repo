'use strict';
const { StatusCodes } = require('http-status-codes');
const { resourceLimits } = require('worker_threads');
const { jwtDecode } = require('jwt-decode');
const { getInternalNow,getDisplayDateTime } = require('../../../lib/dateTime');
const { formatLogMessage } = require('../../../lib/helpers.js');

// Reference https://www.mongodb.com/docs/manual/reference/method/js-collection/ for mongodb commands

module.exports = async function (fastify, opts) {
  //add createIndexes here.
  const collectionName = 'alerts';
  const db = fastify.mongo.db.collection(collectionName);

  // Get single  record
  //==============================================================================================================
  fastify.get('/', async function (request, reply) {
    let filter = {};
    const { updatedDateTime } = request.query;
    const now = getInternalNow();

    //gets alerts that are in proper time frame,(not expired or future)
    filter.startDateTime = { $lte: now };
    filter.endDateTime = { $gte: now };
    //filter.status = { $ne: 'deleted' };
    filter.status = 'published';
    if (updatedDateTime) {
      if (!isNaN(Date.parse(updatedDateTime))) {
        filter.updatedDateTime = { $gt: updatedDateTime };
      } else {
        return reply
          .status(StatusCodes.BAD_REQUEST)
          .send({ message: 'alert api error: Invalid updatedDateTime format.' });
      }
    }

    try {
      const result = await db.find(filter).toArray();

      request.log.debug(formatLogMessage(request, reply), 'api log');
      return result;
    } catch (err) {
      request.log.error(formatLogMessage(request, reply, err), 'api log');
      return reply.status(StatusCodes.BAD_REQUEST).send({ message: err.message });
    }
  });
};
