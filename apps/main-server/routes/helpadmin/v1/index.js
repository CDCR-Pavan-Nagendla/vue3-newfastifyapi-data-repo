'use strict';
const { StatusCodes } = require('http-status-codes');
const { now } = require('../../../lib/dates.js');

// Reference https://www.mongodb.com/docs/manual/reference/method/js-collection/ for mongodb commands

module.exports = async function (fastify, opts) {
  //add createIndexes here.
  const collectionName = 'help';
  const db = fastify.mongo.db.collection(collectionName);

  // db.createIndex({ userKey: 1 });

  // Get single  record
  //==============================================================================================================
  fastify.get('/:_id', async function (request, reply) {
    const _id = new fastify.mongo.ObjectId(request.params._id);

    try {
      const result = await db.findOne({ _id });
      return result;
    } catch (err) {
      request.log.error(err);
      return reply.status(StatusCodes.BAD_REQUEST).send({ message: err.message });
    }
  });

  // Search with query parmas for  records
  //==============================================================================================================

  fastify.get('/', async function (request, reply) {
    let filter = {};
    let sort = {};
    const { skip, limit } = request.query;

    if (request.query.filter) {
      filter = { ...filter, ...JSON.parse(request.query.filter) };
    }

    if (request.query.sort) {
      sort = { ...sort, ...JSON.parse(request.query.sort) };
    }

    // Build pipeline conditionally for data return
    const aggregatePipeline = [];

    // Only add $match if filter is a non-empty object
    if (filter && Object.keys(filter).length > 0) {
      aggregatePipeline.push({ $match: filter });
    }

    aggregatePipeline.push(
      { $skip: skip ? parseInt(skip) : 0 },
      { $limit: limit ? parseInt(limit) : 10 },
      { $sort: sort && Object.keys(sort).length > 0 ? sort : { displayName: 1 } }
    );

    try {
      const promiseArray = [];
      promiseArray.push(await db.aggregate(aggregatePipeline).toArray());
      promiseArray.push(await db.countDocuments(filter));

      const [data, total] = await Promise.all(promiseArray);

      const result = {};
      result.data = data;
      result.total = total;
      result.skip = skip ? parseInt(skip) : 0;
      result.limit = limit ? parseInt(limit) : 10;

      return result;
    } catch (err) {
      request.log.error(err);
      return reply.status(StatusCodes.BAD_REQUEST).send({ message: err.message });
    }
  });

  // Add new record
  //==============================================================================================================

  fastify.post('/new', async function (request, reply) {
    const { title, url, description, type, active, username } = request.body;

    try {
      const newRec = {
        title: title,
        url: url,
        description: description,
        type: type,
        active: active,
        createdBy: username,
        createdAt: now(),
        lastUpdatedBy: username,
        lastUpdatedAt: now(),
      };
      const result = await db.insertOne(newRec);
      return result;
    } catch (err) {
      request.log.error(err);
      reply.status(StatusCodes.BAD_REQUEST).send({ message: err.message });
    }
  });

  // Update/patch single  record
  //==============================================================================================================

  fastify.post('/:_id', async function (request, reply) {
    const { _id } = request.params;

    try {
      const filter = { _id: new fastify.mongo.ObjectId(_id) };
      const body = request.body;
      body.lastUpdatedAt = now();

      const result = await db.updateOne(filter, { $set: { ...body } });

      return result;
    } catch (err) {
      request.log.error(err);
      reply.status(StatusCodes.BAD_REQUEST).send({ message: err.message });
    }
  });

  // Delete single  record
  //==============================================================================================================

  fastify.delete('/:_id', async function (request, reply) {
    const _id = new fastify.mongo.ObjectId(request.params._id);

    try {
      const result = await db.deleteOne({ _id });

      return result;
    } catch (err) {
      request.log.error(err);
      return reply.status(StatusCodes.BAD_REQUEST).send({ message: err.message });
    }
  });
};
