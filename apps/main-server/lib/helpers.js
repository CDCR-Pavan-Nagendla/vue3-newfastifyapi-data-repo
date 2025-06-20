'use strict';

const convertBoolToYN = function (input) {
  switch (input) {
    case undefined:
      return 'N';
      break;

    case 'Y':
    case true:
    case 'true':
      return 'Y';
      break;

    case 'N':
    case false:
    case 'false':
      return 'N';
      break;

    default:
      return 'N';
      break;
  }

  if (input === undefined || typeof input !== 'boolean') {
    return '';
  }
  if (input) {
    return 'Y';
  } else {
    return 'N';
  }
};

const imagePrefix = 'data:image/jpeg;base64,';

function formatLogMessage(request, reply, error = '') {
  const apiLog = {
    url: request.url,
    api: request.routerPath,
    statusCode: error ? error.statusCode : reply.statusCode,
    elapsedTime: reply.elapsedTime,
    query: request.query,
    params: request.params,
    body: request.body,
    error: error,
    user: request.authPayload.preferred_username,
  };
  return apiLog;
}

module.exports = { convertBoolToYN, imagePrefix, formatLogMessage };
