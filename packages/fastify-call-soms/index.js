'use strict';

const fp = require('fastify-plugin');
const { z } = require('zod');

const http = require('http');
const https = require('https');
const axios = require('axios');
const tough = require('tough-cookie');

//
// Fastify log
//
let log;

//
// SOMS configuration
//
let somsConfig;

//
// The service connector
//
let axiosInstance;

//
// The SOMS access token and its create time
//
let accessTokenObject;

//
// Expire the token 3 min early in case of server clock drift
//
const EARLY = 180; // 3 min

//
// A error response for when there is no response from
// the SOMS server and a response is made up
//
const formattedErrorResponse = {
  errorMessages: [],
  subCount: 1,
  statusCode: 0,
  status: false,
};

//
// Define the SOMS wrapper config object
//
// https://github.com/validatorjs/validator.js/blob/master/src/lib/isURL.js
//
const somsConfigSchema = z.object({
  authUrl: z.string().url().describe('SOMS wrapper authentication URL - authUrl'),
  authKey: z.string().describe('SOMS wrapper authentication key - authKey'),
  timeout: z.coerce.number().nonnegative().describe('SOMS wrapper timeout in ms - timeout'),
  username: z.string().describe('SOMS wrapper username - username'),
  baseUrl: z.string().url().describe('SOMS wrapper base URL - baseUrl'),
});

// @ts-ignore
async function plugin(fastify, opts) {
  //
  // Get the fastify log
  //
  log = fastify.log;

  //
  // Get the soms configuration
  //
  somsConfig = opts.soms;

  log.info(`somsConfig: ${JSON.stringify(redactedParams(somsConfig))}`);
  somsConfig = somsConfigSchema.parse(somsConfig); // This throws if the SOMS config isn't correctly formed

  //
  // Create a axios instance
  //
  axiosInstance = await createService(somsConfig);

  /**
   * Call a SOMS GET API
   *
   * @param {*} request
   * @param {*} reply
   * @param {*} uri
   * @returns
   */
  async function somsGet(request, reply, uri) {
    log.info(`GET forwarding to remote GET service at ${somsConfig.baseUrl}/${uri}`);
    log.info(`GET request.query ${JSON.stringify(redactedParams(request.query))} `);

    const somsModule = uri.split('/')[0];

    return await processCall(request, reply, uri, somsModule, false);
  }
  fastify.decorate('somsGet', somsGet);

  /**
   * Call a SOMS POST API
   *
   * @param {*} request
   * @param {*} reply
   * @param {*} uri
   * @returns
   */
  async function somsPost(request, reply, uri) {
    log.info(`POST forwarding to remote POST service at ${somsConfig.baseUrl}/${uri}`);
    log.info(`POST request.body ${JSON.stringify(request.body)}`);
    log.info(`POST request.query ${JSON.stringify(redactedParams(request.query))} `);

    const somsModule = uri.split('/')[0];

    return await processCall(request, reply, uri, somsModule, true);
  }
  fastify.decorate('somsPost', somsPost);
}

/**
 * Redact secret stuff
 *
 * @param {*} params
 * @returns
 */
function redactedParams(params) {
  let redactStr = '';
  let { ...paramsObject } = params;
  if (paramsObject && paramsObject.authentication) {
    if (paramsObject.authentication.accessToken) {
      redactStr = paramsObject.authentication.accessToken;
      paramsObject.authentication.accessToken =
        redactStr.substring(0, 2) + '...' + redactStr.substring(redactStr.length - 2);
    }
    if (paramsObject.authentication.payload && paramsObject.authentication.payload.scp) {
      redactStr = paramsObject.authentication.payload.scp;
      paramsObject.authentication.payload.scp =
        redactStr.substring(0, 2) + '...' + redactStr.substring(redactStr.length - 2);
    }
  }
  if (paramsObject && paramsObject.headers && paramsObject.headers.authorization) {
    redactStr = paramsObject.headers.authorization;
    paramsObject.headers.authorization = redactStr.substring(0, 2) + '...' + redactStr.substring(redactStr.length - 2);
  }
  if (paramsObject && paramsObject.apiperms && paramsObject.apiperms.permissions) {
    if (paramsObject.apiperms && paramsObject.apiperms.permissions) {
      paramsObject.apiperms.permissions = `${paramsObject.apiperms.permissions.length} API permissions`;
    }
  }
  if (paramsObject && paramsObject.authKey) {
    redactStr = paramsObject.authKey;
    paramsObject.authKey = redactStr.substring(0, 2) + '...' + redactStr.substring(redactStr.length - 2);
  }
  if (paramsObject && paramsObject.authKey) {
    redactStr = paramsObject.username;
    paramsObject.username = redactStr.substring(0, 2) + '...' + redactStr.substring(redactStr.length - 2);
  }

  return paramsObject;
}

/**
 * Verify if the SOMS API accessToken is still valid
 *
 * @returns
 */
async function verifyAccessToken() {
  log.debug('verifyAccessToken()');

  let accessToken;

  //
  // There is no access token or the access token has expired get a new one
  //
  if (!accessTokenObject || accessTokenObject.expireTime - EARLY < Math.round(Date.now() / 1000)) {
    log.info('SOMS access token has expired, getting a new one.');
    accessToken = await getNewAccessToken(somsConfig);
  } else {
    log.info('SOMS access token is still valid.');
    accessToken = accessTokenObject.accessToken;
  }

  return accessToken;
}

/**
 * Get a NEW SOMS API accessToken
 *
 * {
 * "status": "OK",
 * "data": {
 *   "token": "eyJhbG...aJ6vHzc"
 * },
 * "message": ""
 * }
 *
 * @returns
 */
async function getNewAccessToken() {
  log.debug(`getNewAccessToken() from remote service at ${somsConfig.authUrl}`);

  let result;
  let errorResult;

  let accessToken;
  let jwtToken;

  const headers = { authenticationkey: somsConfig.authKey };

  //
  // Call the SOMS authentication API and return the accessToken
  //
  try {
    result = await axiosInstance.get(somsConfig.authUrl, { headers });

    //
    // Got a result status code of 200
    // Everything else goes to the catch block
    //
    log.info(`Successfully called get() remote service on path ${somsConfig.authUrl} to get a SOMS access token`);

    //
    // Extract the accessToken
    // It could be a raw string or in result.data.data.token
    //
    if (result.data.data === undefined) {
      accessToken = result.data;
    } else {
      accessToken = result.data.data.token;
    }

    jwtToken = parseJwt(accessToken);

    //
    // Create a new accessTokenObject
    //
    // There is a exp (expiration) timestamp in the access token but the iat (issued at) timestamp is always zero
    // so use the current date/time
    //
    accessTokenObject = {
      createTime: Math.round(Date.now() / 1000),
      expireTime: jwtToken.exp,
      accessToken: accessToken,
    };
  } catch (err) {
    errorResult = {
      status: (err.response && err.response.status) || err.errno || 500,
      statusText: (err.response && err.response.statusText) || err.message || err.toString(),
      message: (err.message || err.toString()) + ' at URL:' + somsConfig.authUrl,
    };

    log.error('Service Error', { errDetails: { ...errorResult } });

    throw errorResult;
  }

  return accessToken;
}

/**
 * Parse the SOMS API accessToken
 *
 * {
 *   "tokenid": "96932353-3b4c-4143-96d6-72058f42948f",
 *   "exp": 1709673558,
 *   "iat": 0
 * }
 *
 * @param {*} token
 * @returns
 */
function parseJwt(token) {
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
}

/**
 * Build the headers
 *
 * Pass though the original headers and add new headers
 * based on the somsModule's header method
 *
 * @param {*} somsModule
 * @param {*} request (not used)
 * @param {*} accessToken
 * @returns
 */
// eslint-disable-next-line no-unused-vars
function buildHeaders(somsModule, request, accessToken) {
  const headers = {};

  if (somsModule == 'sapogt') {
    // Method "C" Header shs and username
    headers.shs = accessToken;
    headers.username = somsConfig.username;
  } else if (somsModule == 'calcit' || somsModule == 'emsupvcontact') {
    // Method "B" Header has authtoken
    headers.authtoken = accessToken;
  } else {
    // Method "A" default Header has authtoken and username, Query param has shs
    headers.authtoken = accessToken;
    headers.username = somsConfig.username;
  }

  return headers;
}

/**
 * Build the query parameters
 *
 * Pass though the original query parameters and add new query parameters
 * based on the somsModule's query parameter method
 *
 * @param {*} somsModule
 * @param {*} request
 * @param {*} accessToken (not used)
 * @returns
 */
// eslint-disable-next-line no-unused-vars
function buildQueryParams(somsModule, request, accessToken) {
  if (somsModule == 'sapogt') {
    // Method "C" No query parameters
  } else if (somsModule == 'calcit' || somsModule == 'emsupvcontact') {
    // Method "B" No query parameters
  } else {
    // Method "A" default Query parameter has shs
    request.query.shs = somsConfig.authKey;
  }

  let qp = new URLSearchParams(request.query).toString();

  if (qp) {
    qp = '?' + qp;
  }

  return qp;
}

/**
 * Create a formatted an error result message
 *
 * If err.response is undefined the axios socket had an error
 * such as a HTTP communication error and could not contact the SOMS
 * server for a response.
 *
 * In this case return a made up a formatted error response.
 *
 * Also do this for status 404 to avoid returning a big block of HTML.
 *
 * Also do this for status 401 and 403 to return a consistently formatted
 * error message> This error message will trigger a try again with a
 * new access token.
 *
 * @param {*} err
 * @returns
 */
async function createErrorResponse(err) {
  let result;

  if (
    err.response === undefined ||
    err.response.status == 401 ||
    err.response.status == 403 ||
    err.response.status == 404
  ) {
    const errMsg = {
      status: (err.response && err.response.status) || err.errno || 500,
      message: (err.message || err.toString()) + ' at URL:' + somsConfig.baseUrl,
    };

    result = formattedErrorResponse;
    result.errorMessages[0] = { errorCode: `${errMsg.status}`, errorDesc: errMsg.message };

    if (
      err.response === undefined ||
      err.response.data === undefined ||
      err.response.data.errorMessages === undefined
    ) {
      result.errorMessages.push('Unknown error');
    } else {
      //
      // Some errors do not have an iterator
      //
      if (typeof err[Symbol.iterator] === 'function') {
        result.errorMessages.push(...err.response.data.errorMessages);
      } else {
        result.errorMessages.push(err.response.data.errorMessages);
      }
    }

    result.statusCode = errMsg.status;
  } else {
    //
    // The SOMS API server returned an error and error message
    // Return the response from the server
    //
    result = err.response.data;
  }

  return result;
}

/**
 * Forward the call to the SOMS API
 *
 * @param {*} uri
 * @param {*} data
 * @param {*} headers
 * @param {*} queryParams
 * @param {*} isPost
 * @returns
 */
async function forwardCall(uri, data, headers, queryParams, isPost) {
  let result;

  //
  // Forward the GET call to the SOMS API
  //
  try {
    if (isPost) {
      log.debug(`Forwarding POST to remote service at ${somsConfig.baseUrl}/${uri}`);
      result = await axiosInstance.post(somsConfig.baseUrl + '/' + uri + queryParams, data, { headers });
    } else {
      log.debug(`Forwarding GET to remote service at ${somsConfig.baseUrl}/${uri}`);
      result = await axiosInstance.get(somsConfig.baseUrl + '/' + uri + queryParams, { headers });
    }

    result = result.data;

    log.info(`Successfully called remote service at ${somsConfig.baseUrl}/${uri}`);
  } catch (err) {
    log.debug(`Error calling remote service at ${somsConfig.baseUrl}/${uri}`);

    result = await createErrorResponse(err);
    log.error('Service Error', { errDetails: { ...result } });
  }

  return result;
}

/**
 * Process the Get/POST call
 *
 * @param {*} request
 * @param {*} reply
 * @param {*} uri
 * @param {*} somsModule
 * @param {*} isPost
 * @returns
 */
async function processCall(request, reply, uri, somsModule, isPost) {
  let accessToken;
  let headers;
  let queryParams;
  let result;

  //
  // Verify the access token, get a new one of needed
  // Throws an error if it doesn't work
  //
  try {
    accessToken = await verifyAccessToken();
  } catch (errorResult) {
    return errorResult;
  }

  //
  // Execute any callback functions
  // Throws an error if any callback fails
  //
  // if (somsConfig.options && somsConfig.options.callbacks) {
  //   for (let callback of somsConfig.options.callbacks) {
  //     try {
  //       if (!await callback(somsConfig, params, data)) {
  //         log.debug(`Request body has changed, new body ${JSON.stringify(data)}`)
  //       }
  //     } catch (errorResult) {
  //       return errorResult
  //     }
  //   }
  // }

  //
  // Set headers and query params
  //
  headers = buildHeaders(somsModule, request, accessToken);
  queryParams = buildQueryParams(somsModule, request, accessToken);

  //
  // Forward the call to the SOMS API
  //
  result = await forwardCall(uri, request.body, headers, queryParams, isPost);

  //
  // TODO still needed? Special case of invalid token from SOMS
  //
  // {
  //   "status": "ERROR",
  //   "message": "01:Invalid Token"
  // }
  if (result.status == 'ERROR' && result.message == '01:Invalid Token') {
    result.statusCode = 401;
  }

  //
  // If the response from the SOMS API was 401 Unauthorized or 403 Forbidden
  // try one more time after getting a new access token
  //
  if (result.statusCode == 401 || result.statusCode == 403) {
    log.info(`Access token was rejected with status code ${result.statusCode}, trying again with a new access token.`);

    //
    // Get a new access token
    // Throws an error if it doesn't work
    //
    try {
      accessToken = await getNewAccessToken();
    } catch (errorResult) {
      return errorResult;
    }

    //
    // Set headers and query params
    //
    headers = buildHeaders(somsModule, request, accessToken);
    queryParams = buildQueryParams(somsModule, request, accessToken);

    //
    // Forward the GET call to the SOMS API
    //
    result = await forwardCall(uri, request.body, headers, queryParams, isPost);
  }

  return result;
}

/**
 * Create a service connector
 *
 * @param {*} somsConfig
 * @returns
 */
async function createService(somsConfig) {
  //
  // Create a axios configuration
  //
  const axiosConfig = {
    baseURL: somsConfig.baseUrl,
    timeout: somsConfig.timeout,
    headers: {},
    jar: new tough.CookieJar(), // This is ignored until the assignment below
    withCredentials: true,
    proxy: false, // disable automatic proxy detection
  };

  //
  // Create HTTP Agent Options
  // Keep-alive support for http(s) sockets - https://github.com/node-modules/agentkeepalive
  // When keepAlive is false, then keepAliveMsecs, freeSocketTimeout, maxFreeSockets are ignored.
  //
  // TODO const????
  let httpAgentOptions = {
    keepAlive: true, // Keep sockets around in a pool to be used by other requests in the future. Default = true
    keepAliveMsecs: 1000, // Specifies the initial delay in milliseconds for TCP Keep-Alive packets. Default = 1000 = 1 sec
    maxSockets: 10, // Maximum number of sockets to allow per host. Default = Infinity
    maxFreeSockets: 5, // Maximum number of sockets (per host) to leave open in a free state. Default = 256
    timeout: somsConfig.timeout, // Sets the working socket to timeout after "timeout" milliseconds of inactivity
    freeSocketTimeout: 30000, // Sets the free socket to timeout after freeSocketTimeout milliseconds of inactivity on the free socket. 30000 = 30 secs
    rejectUnauthorized: false, // https://github.com/Bahn-X/express-http-proxy - ignore self-signed certificates
  };

  axiosConfig.httpAgent = new http.Agent(httpAgentOptions);
  axiosConfig.httpsAgent = new https.Agent(httpAgentOptions);

  axiosConfig.httpAgent.options.timeout = httpAgentOptions.timeout;
  axiosConfig.httpsAgent.options.timeout = httpAgentOptions.timeout;

  //
  // Initialize Axios object
  //
  return axios.create(axiosConfig);
}

module.exports = fp(plugin, {
  fastify: '5.x',
  name: 'fastify-call-soms',
});
