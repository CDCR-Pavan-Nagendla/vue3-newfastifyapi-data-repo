'use strict';
const { StatusCodes } = require('http-status-codes');
const { calcEtagandUpdateHeaders } = require('simple-etag');
const { jwtDecode } = require('jwt-decode');

function getInitials(fullName) {
  const allNames = fullName.trim().split(' ');
  const initials = allNames.reduce((acc, curr, index) => {
    if (index === 0 || index === allNames.length - 1) {
      acc = `${acc}${curr.charAt(0).toUpperCase()}`;
    }
    return acc;
  }, '');
  return initials;
}

module.exports = async function (fastify, opts) {
  fastify.get('/', async function (request, reply) {
    const headers = request.headers;
    const authorization = headers ? headers.authorization || headers.Authorization : '';

    const myInfo = {
      username: '',
      email: '',
      name: '',
      initials: '',
      roles: [],
    };

    if (authorization) {
      // Separate the token from the word 'Bearer'
      const tokenParts = authorization.split(' ');
      // request.log.debug({ authorization });
      if (tokenParts && tokenParts.length > 1) {
        try {
          const decoded = jwtDecode(tokenParts[1]);
          request.log.debug({ authorization, decoded });
          myInfo.username = decoded.preferred_username || '';
          myInfo.email = decoded.email || '';
          myInfo.name = decoded.name || '';
          myInfo.initials = getInitials(myInfo.name);
          myInfo.roles = decoded.realm_access.roles;
        } catch (e) {
          request.log.warn(e, ' JWT decode error for token: ' + authorization);
        }
      }
    }
    const maxAge = fastify.appconfig.get('cacheControl.me.maxAge');
    const returnCode = calcEtagandUpdateHeaders(request, reply, myInfo, maxAge, null);
    if (returnCode === StatusCodes.NOT_MODIFIED) {
      return reply.code(StatusCodes.NOT_MODIFIED).send('Reply not modified since last request');
    } else {
      return myInfo;
    }
  });
};
