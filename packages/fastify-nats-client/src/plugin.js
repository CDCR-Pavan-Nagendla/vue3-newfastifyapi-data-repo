/*
 * Copyright 2018-2023 the original author or authors.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
'use strict';

// const assert = require('assert').strict
const fp = require('fastify-plugin');
const NATS = require('nats');

const defaultNATSServerURL = 'nats://demo.nats.io:4222';

// async function to wrap NATS-related stuff
// @ts-ignore
async function natsWrapper(fastify, options = {}, natsOptions) {
  try {
    const nc = await NATS.connect(natsOptions);
    fastify.log.info(`fastify-nats-client: NATS connectected to ${nc.getServer()}`);

    fastify.decorate('NATS', NATS);
    fastify.decorate('nc', nc);

    // @ts-ignore
    fastify.addHook('onClose', async (instance) => {
      // @ts-ignore
      if (options.drainOnClose === true) {
        fastify.log.info('fastify-nats-client: Draining NATS connection');
        await nc.drain();
      } else {
        fastify.log.info('fastify-nats-client: Flushing and closing NATS connection');
        await nc.flush();
        await nc.close();
      }
    });
    // This is only called if the application calls close on the connection
    // If the connection closes due to the server going away, this is not called
    nc.closed().then((err) => {
      if (err) {
        fastify.log.error(`fastify-nats-client: NATS connection exited because of error: ${err.message}`);
      } else {
        fastify.log.info('fastify-nats-client: NATS connection closed');
      }
    });

    // Monitor the NATS instance for status changes
    (async () => {
      for await (const s of nc.status()) {
        fastify.log.trace(s, 'fastify-nats-client: NATS instance status change');
        // Not positive we want to throw an error when the NATS server gets an error
        // Not sure if that means the server is no longer able to respond or if we can
        // keep talking to it.
        if (s.type === NATS.Events.Error) {
          // debug(`NATS instance status change ${JSON.stringify(s)}`)
          fastify.log.error(s, 'fastify-nats-client: NATS server encountered an error');
        }
      }
      fastify.log.debug('fastify-nats-client: NATS status monitoring closed');
    })();
  } catch (e) {
    fastify.log.error(e, 'fastify-nats-client: Unable to connect to NATS server(s)');
    throw new Error('fastify-nats-client: Unable to connect to NATS server(s)');
  }
}

// @ts-ignore
async function fastifyNats(fastify, options) {
  const {
    enableDefaultNATSServer = false,
    // drainOnClose = false, // commented because not used directly here
    natsOptions = {},
  } = options;

  if (natsOptions.servers === undefined || natsOptions.servers === null || natsOptions.servers.length < 1) {
    if (enableDefaultNATSServer === true) {
      natsOptions.servers = defaultNATSServerURL;
    } else {
      throw new Error(
        `fastify-nats-client: Must specify NATS Server/s URL, the default one (${defaultNATSServerURL}) is disabled`
      );
    }
  }

  // wrap NATS-related async stuff
  await natsWrapper(fastify, options, natsOptions);
}

module.exports = fp(fastifyNats, {
  fastify: '^5.0.0',
  name: 'fastify-nats-client',
});
