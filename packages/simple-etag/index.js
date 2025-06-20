// @ts-nocheck
const crypto = require('node:crypto');
const { serialize } = require('v8');

/**
 * Calculates a SHA256 hash of the data passed to it
 * @param {string | buffer | Object} data
 * @returns sha256 string hash of the data
 * @throws if data is null or undefined
 */
const calcEtag = function (data) {
  if (data == null || data == undefined) {
    throw new TypeError('argument data to function calcEtag is required');
  }
  let newPayload = data;

  // validate argument
  if (typeof newPayload !== 'string' && !Buffer.isBuffer(newPayload)) {
    try {
      newPayload = serialize(newPayload);
    } catch (e) {
      // If the buffer is too large, it will throw an error
      return '';
    }
    // throw new TypeError('argument data must be string, Buffer');
  }

  if (newPayload.length === 0) {
    // fast-path empty
    // return '0-2jmj7l5rSw0yVb/vlWAYkK/YBwk';
    return '';
  }

  const hashAlgo = crypto.createHash('sha256');
  hashAlgo.update(newPayload);
  const hash = hashAlgo.digest('base64');
  return hash;
};

// The number of seconds in a year
const secondsInAYear = 31536000;

/**
 * Calculate the eTag for a reply and set the last Modified date if specified
 * @param {object} request Fastify request
 * @param {object} reply Fastify reply
 * @param {number} data  The data to calculate the eTag on
 * @param {number} maxAge  Optional time (in secods) that the browser will cache the response for.
 * The max number that can be specified is 1 year which is 31536000 seconds.
 * @param {string} modifiedDate Optional to set the date the data was last modified.
 *   ex. new Date().toUTCString(), or new Date("Wed, 17 May 2017 04:44:36 GMT").toUTCString()
 * @returns The old and new etags in an object and if the last modified dates are the same
 * @throws if data is null or undefined
 */
const calcEtagandUpdateHeaders = function (request, reply, data, maxAge = null, modifiedDate = null) {
  const start_time = process.hrtime();
  const hash = calcEtag(data); // This throws if data is null or undefined
  const end_time = process.hrtime(start_time);

  const newEtag = hash;
  // Get the ETag from the last request the browser made for this data
  // https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/If-None-Match
  const oldEtag = request.headers['if-none-match'] || request.headers['If-None-Match'] || '';

  // Set the etag for this data
  reply.header('ETag', newEtag);
  // Get the last modified date of the last request
  // https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/If-Modified-Since
  let lastModifiedSinceDate;
  const ifModifiedSinceHeader = request.headers['if-modified-since'] || request.headers['If-Modified-Since'] || '';
  if (ifModifiedSinceHeader) {
    try {
      lastModifiedSinceDate = new Date(ifModifiedSinceHeader).toUTCString();
    } catch (e) {
      request.log.debug(`calcEtagandUpdateHeaders: unable to parse if-modified-since date ${ifModifiedSinceHeader}`);
    }
  }

  // Try and parse the date that was sent to us
  let newModifiedDate = new Date().toUTCString(); // Start out with today (current date/time)
  if (modifiedDate) {
    try {
      // Try to parse what was sent it
      newModifiedDate = new Date(modifiedDate).toUTCString();
    } catch (e) {
      request.log.debug(`calcEtagandUpdateHeaders: unable to parse passed in modifiedDate date ${modifiedDate}`);
    }
  }

  // Set the maxAge in seconds this data can be cached for
  if (maxAge && !isNaN(maxAge)) {
    reply.header('Cache-Control', `max-age=${Math.min(Number(maxAge), secondsInAYear)}`); // Time in seconds.
  }

  let returnModifiedDate;
  let statusCode;

  // Figure out what date to set in the header
  // and set the return status code
  if (newEtag === oldEtag) {
    if (lastModifiedSinceDate) {
      // Use date from last calculation since the etag is the same
      returnModifiedDate = lastModifiedSinceDate;
    } else {
      // use passed in date, or today
      returnModifiedDate = newModifiedDate;
    }
    statusCode = 304; // NOT MODIFIED
  } else {
    // use passed in date, or today
    returnModifiedDate = newModifiedDate;
    statusCode = 200; // OK and MODIFIED
  }

  reply.header('Last-Modified', returnModifiedDate);
  const headers = reply.getHeaders();
  request.log.debug({
    msg: 'calcEtagandUpdateHeaders',
    hashingExecutionTime: `${end_time[0] * 1000 + end_time[1] / 1000000} ms`,
    oldEtag,
    newEtag,
    replyHeaders: headers,
    statusCode,
  });
  return statusCode;
};

module.exports = {
  calcEtag,
  calcEtagandUpdateHeaders,
};
