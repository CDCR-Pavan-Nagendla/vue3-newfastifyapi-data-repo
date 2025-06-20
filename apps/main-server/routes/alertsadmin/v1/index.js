'use strict';
const { StatusCodes } = require('http-status-codes');
const { resourceLimits } = require('worker_threads');
const { jwtDecode } = require('jwt-decode');
const { getInternalNow, getDisplayDateTime } = require('../../../lib/dateTime');
const { formatLogMessage } = require('../../../lib/helpers.js');

// Reference https://www.mongodb.com/docs/manual/reference/method/js-collection/ for mongodb commands

module.exports = async function (fastify, opts) {
  //add createIndexes here.
  const collectionName = 'alerts';
  const db = fastify.mongo.db.collection(collectionName);
  const prefsDb = fastify.mongo.db.collection('userPreferences');

  // Get single  record
  //==============================================================================================================
  fastify.get('/', async function (request, reply) {
    let filter = {};

    if (request.query.filter) {
      filter = { ...JSON.parse(request.query.filter) };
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

  //==============================================================================================================

  fastify.post('/', async function (request, reply) {
    //this post call handles adds and updates depending on if a mongo id (_id) is passed.
    const payload = request.authPayload;

    const { _id, clearAcks = false, ...adminAlertData } = request.body;
    const hasValidMongoId = _id !== undefined && _id.length === 24 ? true : false;

    let result;

    try {
      if (hasValidMongoId) {
        console.log('updating existing mongo record');
        const objectId = new fastify.mongo.ObjectId(_id);
        const filter = { _id: objectId };

        if (adminAlertData.status === 'deleted' && adminAlertData.deletedBy === '') {
          adminAlertData.deletedDateTime = getDisplayDateTime(getInternalNow(), 'yyyy-MM-dd HH:mm');
          adminAlertData.deletedBy = payload.preferred_username;
        }

        if (adminAlertData.status !== 'deleted') {
          adminAlertData.deletedDateTime = '';
          adminAlertData.deletedBy = '';
        }

        adminAlertData.updatedBy = payload.preferred_username;
        adminAlertData.updatedDateTime = getDisplayDateTime(getInternalNow(), 'yyyy-MM-dd HH:mm');

        result = await db.findOneAndReplace(filter, adminAlertData);

        if (clearAcks) {
          await clearAcknowledgements(objectId);
        }
      } else {
        adminAlertData.createdBy = payload.preferred_username;
        adminAlertData.createdDateTime = getDisplayDateTime(getInternalNow(), 'yyyy-MM-dd HH:mm');
        adminAlertData.updatedBy = payload.preferred_username;
        adminAlertData.updatedDateTime = getDisplayDateTime(getInternalNow(), 'yyyy-MM-dd HH:mm');

        try {
          result = await db.insertOne(adminAlertData);
        } catch (err) {
          let message = '';

          if (err.errorResponse.code === 11000) {
            message = 'An entry by this name or location already exists.';
          } else {
            message = 'An unknown error occurred.';
          }
          request.log.error(formatLogMessage(request, reply, err), 'api log');
          return reply.status(StatusCodes.BAD_REQUEST).send({ message: message });
        }
      }

      request.log.debug(formatLogMessage(request, reply), 'api log');
      return result;
    } catch (err) {
      request.log.error(formatLogMessage(request, reply, err), 'api log');
      return reply.status(StatusCodes.BAD_REQUEST).send({ message: err.message });
    }
  });

  // Delete single  record
  //==============================================================================================================

  fastify.delete('/:_id', async function (request, reply) {
    const _id = new fastify.mongo.ObjectId(request.params._id);

    try {
      const deleteResult = await db.deleteOne({ _id: _id });

      if (deleteResult.deletdCount === 0) {
        throw new Error('Alert document not found or not deleted.');
      }
      //if found, then updates dbPrefs to remove acknowledgements.

      const prefsUpdateResult = await clearAcknowledgements(_id);

      if (prefsUpdateResult.modifiedCount === 0) {
        console.log('No documents were updated in userPreferences.');
      }

      request.log.debug(formatLogMessage(request, reply), 'api log');
      reply.status(StatusCodes.OK).send({ statusCode: StatusCodes.OK, message: 'Delete successful' });
    } catch (err) {
      request.log.error(formatLogMessage(request, reply, err), 'api log');
      reply.code(500).send({ error: 'Transaction failed', details: err.message });
    }
  });
  //==============================================================================================================
  const clearAcknowledgements = async (_id) => {
    try {
      const prefsUpdateResult = await prefsDb.updateMany(
        {
          $or: [
            { 'alertsAcknowledged._id': _id.toString() },
            { 'web.alertsAcknowledged._id': _id.toString() },
            { 'mobile.alertsAcknowledged._id': _id.toString() },
          ],
        },
        {
          $pull: {
            alertsAcknowledged: { _id: _id.toString() },
            'web.alertsAcknowledged': { _id: _id.toString() },
            'mobile.alertsAcknowledged': { _id: _id.toString() },
          },
          $set: {
            // lastUpdated: getDisplayDateTime(getInternalNow(), 'yyyy-MM-dd HH:mm'),
            lastUpdated: getInternalNow(),
          },
        }
      );

      return prefsUpdateResult;
    } catch (err) {
      throw new Error('Error in clearAcknowledgements: ', err);
    }
  };
};
