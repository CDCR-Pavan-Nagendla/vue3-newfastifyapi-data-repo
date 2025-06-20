'use strict';

const fp = require('fastify-plugin');
// @ts-ignore
const oracledb = require('oracledb');
const fs = require('fs');
// const { setTimeout } = require('timers/promises');

// @ts-ignore
function transactScope(pool, fn, cb) {
  // @ts-ignore
  pool.getConnection(function (err, conn) {
    if (err) return cb(err);

    // @ts-ignore
    const commit = (err, res) => {
      if (err) return conn.close(() => cb(err));

      // @ts-ignore
      conn.commit(function (err) {
        conn.close(function () {
          if (err) {
            return cb(err);
          }
          return cb(null, res);
        });
      });
    };

    const promise = fn(conn, commit);

    if (promise && typeof promise.then === 'function') {
      promise.then(
        // @ts-ignore
        (res) => commit(null, res),
        // @ts-ignore
        (e) => commit(e)
      );
    }
  });
}

// @ts-ignore
function transact(fn, cb) {
  if (cb && typeof cb === 'function') {
    // @ts-ignore
    return transactScope(this, fn, cb);
  }

  return new Promise((resolve, reject) => {
    // @ts-ignore
    transactScope(this, fn, function (err, res) {
      if (err) {
        return reject(err);
      }
      return resolve(res);
    });
  });
}

// @ts-ignore
function execute(pool, sql, values, options, cb) {
  // @ts-ignore
  pool.getConnection(function (err, conn) {
    if (err) return cb(err);

    // @ts-ignore
    const done = (err, res) => {
      if (err) return conn.close(() => cb(err));

      conn.close(function () {
        return cb(null, res);
      });
    };

    conn.execute(sql, values, options, done);
  });
}

// @ts-ignore
function query(sql, a2, a3, a4) {
  const promisify = typeof arguments[arguments.length - 1] !== 'function';

  let cb;
  // @ts-ignore
  let values = [];
  let options = {};

  switch (arguments.length) {
    case 2:
      promisify ? (values = a2) : (cb = a2);
      break;
    case 3:
      values = a2;
      promisify ? (options = a3) : (cb = a3);
      break;
    case 4:
      values = a2;
      options = a3;
      cb = a4;
      break;
  }

  if (cb && typeof cb === 'function') {
    // @ts-ignore
    return execute(this, sql, values, options, cb);
  }

  return new Promise((resolve, reject) => {
    // @ts-ignore
    execute(this, sql, values, options, function (err, res) {
      if (err) {
        return reject(err);
      }
      return resolve(res);
    });
  });
}

// @ts-ignore
function getOracleConnection(pool) {
  return Promise.race([
    // @ts-ignore
    oracledb.getConnection().then((conn) => {
      if (oracledb.fastifyInstance) oracledb.fastifyInstance.log.trace('Got an Oracle connection');
      return conn;
    }),
    // @ts-ignore
    new Promise((resolve, reject) => {
      setTimeout(
        () => {
          reject('Timed out waiting to get an Oracle connection');
        },
        oracledb.fastifyOptions && oracledb.fastifyOptions.getConnectionTimeout
          ? oracledb.fastifyOptions.getConnectionTimeout
          : 5000
      );
    }),
  ]);
}

// https://github.com/oracle/node-oracledb/issues/199#issuecomment-1287931999
// @ts-ignore
function getConnection(pool, fastify, options) {
  if (!pool) {
    return Error('fastify-oracledb:getConnection pool is null');
  }
  return Promise.race([
    new Promise((resolve, reject) => {
      //pool
      oracledb.onClose;
      oracledb
        .getConnection()
        // @ts-ignore
        .then((conn) => {
          if (fastify) fastify.log.trace('fastify-oracledb: Got an Oracle connection');
          resolve(conn);
          return conn;
        })
        // @ts-ignore
        .catch((error) => {
          fastify.log.trace(`fastify-oracledb: error: ${error.message}`);
          reject(error.message);
        });
    }),
    // @ts-ignore
    new Promise((resolve, reject) => {
      setTimeout(
        () => {
          reject('fastify-oracledb: Timed out waiting for Oracle connection');
        },
        options && options.getConnectionTimeout ? options.getConnectionTimeout : 5000
      );
    }),
  ]);
}

// @ts-ignore
function decorateFastifyInstance(pool, fastify, options, next) {
  oracledb.fastifyInstance = fastify;
  oracledb.fastifyOptions = options;
  const oracle = {
    getConnection: getOracleConnection.bind(pool),
    pool,
    query: query.bind(pool),
    transact: transact.bind(pool),
  };

  if (options.name) {
    if (!fastify.oracle) {
      fastify.decorate('oracle', Object.assign(oracle, { db: oracledb }));
    }

    if (fastify.oracle[options.name]) {
      return next(Error(`fastify-oracledb: connection name "${options.name}" has already been registered`));
    }

    fastify.oracle[options.name] = oracle;
  } else {
    if (fastify.oracle) {
      return next(Error('fastify-oracledb has already been registered'));
    } else {
      fastify.decorate('oracle', Object.assign(oracle, { db: oracledb }));
    }
  }

  // @ts-ignore
  fastify.addHook('onClose', (instance, done) => {
    fastify.log.info('fastify-oracledb: Closing connection pool');
    try {
      oracledb.getPool().close(0); // If we try to await this, it holds the app open and won't shut down properly
      fastify.log.info(`fastify-oracledb: Connection pool closed`);
      done();
    } catch (error) {
      // @ts-ignore
      fastify.log.error(`fastify-oracledb: Error closing connection pool. error: ${error.message}`);
      done();
    }
  });

  return next();
}

/**
 * Entry point for plugin
 * @param {*} fastify Fastify instance
 * @param {*} options Optional options to pass to OracleDB
 * @param {*} next function that must be called when done inside this function to move on to the next plugin.
 * @returns call to next()
 */
function fastifyOracleDB(fastify, options, next) {
  if (options.client) {
    if (oracledb.Pool.prototype.isPrototypeOf(options.client)) {
      return decorateFastifyInstance(options.client, fastify, options, next);
    } else {
      return next(Error('fastify-oracledb: supplied client must be an instance of oracledb.pool'));
    }
  }

  if (options.poolAlias) {
    try {
      const pool = oracledb.getPool(options.poolAlias); // synchronous, throws error
      return decorateFastifyInstance(pool, fastify, options, next);
    } catch (err) {
      // @ts-ignore
      return next(Error('fastify-oracledb: could not get pool alias' + '-' + err.message));
    }
  }

  if (!options.pool) {
    return next(Error('fastify-oracledb: must supply options.pool oracledb pool options'));
  }

  if (options.thick) {
    if (options.libDir) {
      if (!fs.existsSync(options.libDir)) {
        return next(
          Error(
            `fastify-oracledb: lib ${options.libDir} missing. This is required in thick mode. Did you set env variable LD_LIBRARY_PATH correctly?`
          )
        );
      }
      oracledb.initOracleClient({ libDir: options.libDir });
    } else {
      return next(Error('fastify-oracledb: libDir option is required for thick mode.'));
    }
  }

  if (options.errorOnConcurrentExecute) {
    oracledb.errorOnConcurrentExecute = true;
  }

  if (options.autoCommit) {
    oracledb.autoCommit = true;
  }

  if (options.outFormat) {
    oracledb.outFormat = oracledb[options.outFormat.toUpperCase()];
  }

  if (options.fetchAsString) {
    if (!Array.isArray(options.fetchAsString)) {
      return next(Error('fastify-oracledb: fetchAsString must be an array'));
    }
    // @ts-ignore
    oracledb.fetchAsString = options.fetchAsString.map((t) => oracledb[t.toUpperCase()]);
  }

  if (options.fetchAsBuffer) {
    if (!Array.isArray(options.fetchAsBuffer)) {
      return next(Error('fastify-oracledb: fetchAsBuffer must be an array'));
    }
    // @ts-ignore
    oracledb.fetchAsBuffer = options.fetchAsBuffer.map((t) => oracledb[t.toUpperCase()]);
  }

  // https://github.com/oracle/node-oracledb/issues/199#issuecomment-1287931999
  Promise.race([
    new Promise((resolve, reject) => {
      fastify.log.info(
        `fastify-oracledb: Creating connection pool to ${options.pool.connectString}...  Note:If poolMin=0, this will succeed quickly. If non zero, will try to connect to the database and could time out.`
      );
      oracledb
        .createPool(options.pool)
        // @ts-ignore
        .then((pool) => {
          if (options.testConnection) {
            fastify.log.info(`fastify-oracledb: Pool of ${options.pool.poolMin} created. Testing pool connection ...`);
            getConnection(pool, fastify, options)
              // @ts-ignore
              .then((conn) => {
                conn
                  .execute('select banner from v$version')
                  // @ts-ignore
                  .then((data) => {
                    //Close the connection.
                    conn.close();
                    fastify.log.info(`fastify-oracledb: Successfully connected to ${options.pool.connectString}`);
                    resolve(pool);
                    return;
                  })
                  // @ts-ignore
                  .catch((error) => {
                    // Terminate if the initial connection fails and close the connection.
                    conn.close();
                    reject(`Connection error testing connection - ${error}`);
                    return;
                  });
              })
              // @ts-ignore
              .catch((error) => {
                reject(`Connection error getting a connection - ${error}`);
                return;
              });
          } else {
            fastify.log.info(`fastify-oracledb: Pool of ${options.pool.poolMin} created`);
            resolve(pool);
          }
        })
        // @ts-ignore
        .catch((error) => {
          reject('Failed to create pool' + '-' + error.message);
        });
    }),
    // @ts-ignore
    new Promise((resolve, reject) => {
      setTimeout(() => {
        reject('Timed out waiting to create pool');
      }, options.createPoolTimeout || 9000);
    }),
  ])
    .then((pool) => {
      return decorateFastifyInstance(pool, fastify, options, next);
    })
    .catch((error) => {
      // exit
      return next(Error(`fastify-oracledb: unable to create pool. - ${error}`));
    });
}

// @ts-ignore
module.exports = fp(fastifyOracleDB, {
  fastify: '>=1.1.0',
  name: 'fastify-oracledb',
});
