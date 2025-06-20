'use strict';

require('dotenv').config();
// require('./opentelemetry.js');

const { createFastifyServer } = require('fastify-server-app');
const appService = require('./app.js');

// Create the Fastify application and start it
const app = createFastifyServer(appService);
app.log.debug('Fastify application created');
