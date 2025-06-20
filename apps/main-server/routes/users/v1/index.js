'use strict';
const { StatusCodes } = require('http-status-codes');
const { now } = require('../../../lib/dates.js');
const { calcEtagandUpdateHeaders } = require('simple-etag');

// Reference https://www.mongodb.com/docs/manual/reference/method/js-collection/ for mongodb commands

module.exports = async function (fastify, opts) {
  //add createIndexes here.
  const collectionName = 'users';
  const db = fastify.mongo.db.collection(collectionName);

  // Get single  record
  //==============================================================================================================
  fastify.get('/:_id', async function (request, reply) {
    const _id = new fastify.mongo.ObjectId(request.params._id);

    try {
      const result = await db.findOne({ _id });
      return result;
    } catch (err) {
      request.log.error(err);
      reply.status(StatusCodes.BAD_REQUEST).send({ message: err.message });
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

    // Aggregate pipeline to count onboarding status
    const groupByOnboardingStatusPipeline = [];
    groupByOnboardingStatusPipeline.push({
      $group: {
        _id: '$onboardingStatus.value',
        label: { $first: '$onboardingStatus.label' },
        total: { $sum: 1 },
      },
    });
    groupByOnboardingStatusPipeline.push({
      $sort: { _id: 1 },
    });

    // Aggregate pipeline to count all users with onboardingStatus of 'active'
    const countActiveUsersPipeline = [
      { $match: { 'onboardingStatus.value': 'active' } },
      { $count: 'totalActiveUsers' },
    ];

    // Aggregate pipeline to count all users with onboardingStatus of 'new'
    const countNewUsersPipeline = [{ $match: { 'onboardingStatus.value': 'new' } }, { $count: 'totalNewUsers' }];

    // Aggregate pipeline to count all users whose lastLogin was this week
    const startOfWeek = new Date();
    startOfWeek.setHours(0, 0, 0, 0);
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay()); // Sunday as start
    // Format startOfWeek as "MM/DD/YYYY, hh:mm:ss AM/PM"
    const formattedStartOfWeek = startOfWeek.toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });

    const countThisWeekLoginsPipeline = [
      {
        $match: {
          lastLogin: { $gte: formattedStartOfWeek },
        },
      },
      { $count: 'totalThisWeekLogins' },
    ];

    try {
      const promiseArray = [];
      promiseArray.push(await db.aggregate(aggregatePipeline).toArray());
      promiseArray.push(await db.countDocuments(filter));
      promiseArray.push(await db.aggregate(groupByOnboardingStatusPipeline).toArray());
      promiseArray.push(await db.aggregate(countNewUsersPipeline).toArray());
      promiseArray.push(await db.aggregate(countActiveUsersPipeline).toArray());
      promiseArray.push(await db.aggregate(countThisWeekLoginsPipeline).toArray());

      const [data, total, onboardingStatusCounts, newUsersCount, activeUsersCount, thisWeekLoginsCount] =
        await Promise.all(promiseArray);
      const result = {};
      result.data = data;
      result.total = total;
      result.onboardingStatusCounts = onboardingStatusCounts.map((item) => ({
        _id: item._id,
        label: item.label + ' (' + item.total + ')',
        total: item.total,
      }));
      result.metrics = [];
      result.metrics.push({
        label: 'New Users',
        value: newUsersCount[0]?.totalNewUsers || 0,
      });
      result.metrics.push({
        label: 'Active Users',
        value: activeUsersCount[0]?.totalActiveUsers || 0,
      });
      result.metrics.push({
        label: 'Active This Week',
        value: thisWeekLoginsCount[0]?.totalThisWeekLogins || 0,
      });

      const maxAge = fastify.appconfig.get('cacheControl.users.maxAge');
      const returnCode = calcEtagandUpdateHeaders(request, reply, result, maxAge, null);

      if (returnCode === StatusCodes.NOT_MODIFIED) {
        return reply.code(StatusCodes.NOT_MODIFIED).send('Reply not modified since last request');
      } else {
        return result;
      }
    } catch (err) {
      request.log.error(err);
      reply.status(StatusCodes.BAD_REQUEST).send({ message: err.message });
    }
  });

  // Add new record
  //==============================================================================================================

  fastify.post('/new', async function (request, reply) {
    const { email, name, roles, username, initials } = request.body;
    const [firstName, ...lastNameParts] = name.trim().split(' ');
    const lastName = lastNameParts.join(' ');

    try {
      const newUser = {
        onboardingStatus: { label: 'New', value: 'new' },
        keycloakRoles: roles,
        roles: [],
        email: email,
        userName: username,
        displayName: name,
        initials: initials,
        firstName: firstName,
        lastName: lastName,
        createdBy: username,
        createdAt: now(),
        lastUpdatedBy: username,
        lastUpdatedAt: now(),
        lastLogin: now(),
      };
      const result = await db.insertOne(newUser);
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
      if (body.lastLogin) {
        body.lastLogin = new Date(body.lastLogin).toLocaleString('en-US', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
      } else {
        body.lastUpdatedAt = now();
      }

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
      reply.status(StatusCodes.BAD_REQUEST).send({ message: err.message });
    }
  });
};
