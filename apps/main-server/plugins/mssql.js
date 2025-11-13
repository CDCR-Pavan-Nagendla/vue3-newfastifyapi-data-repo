'use strict';
const fp = require('fastify-plugin');
const config = require('config');
const { Sequelize } = require('sequelize');

module.exports = fp(async function (fastify, opts) {
  const _sqlConfig = await config.get('mssql');

  let authenticationWindows = {
    domain: _sqlConfig.dialectOptions.options.authentication.options.domain,
    username: _sqlConfig.dialectOptions.options.authentication.options.username,
    password: _sqlConfig.dialectOptions.options.authentication.options.password,
  };

  let authenticationSQL = {
    username: _sqlConfig.dialectOptions.options.authentication.options.username,
    password: _sqlConfig.dialectOptions.options.authentication.options.password,
  };

  let sqlConfig = {
    host: _sqlConfig.host,
    schema: _sqlConfig.schema,
    database: _sqlConfig.database,
    dialect: _sqlConfig.dialect,
    timezone: _sqlConfig.timezone,
    logging: _sqlConfig.logging,
    query: {
      raw: _sqlConfig.query.raw,
      logging: _sqlConfig.query.logging,
      type: _sqlConfig.query.type,
    },
    isolationLevel: _sqlConfig.isolationLevel,
    pool: {
      min: +_sqlConfig.pool.min,
      max: +_sqlConfig.pool.max,
      idle: +_sqlConfig.pool.idle,
      acquire: +_sqlConfig.pool.idle,
    },
    dialectOptions: {
      options: {
        instanceName: _sqlConfig.dialectOptions.options.instanceName,
        authentication: {
          type: _sqlConfig.dialectOptions.options.authentication.type,
          options: {},
        },
        connectionRetryTimeout: +_sqlConfig.dialectOptions.options.connectionRetryTimeout,
        connectionTimeout: +_sqlConfig.dialectOptions.options.connectionTimeout,
        requestTimeout: +_sqlConfig.dialectOptions.options.requestTimeout,
        useUTC: _sqlConfig.dialectOptions.options.useUTC,
        encrypt: _sqlConfig.dialectOptions.options.encrypt === 'true' ? true : false,
      },
    },
  };

  if (['sql', 'default'].includes(_sqlConfig.dialectOptions.options.authentication.type)) {
    sqlConfig = Object.assign(sqlConfig, authenticationSQL);
  } else {
    sqlConfig.dialectOptions.options.authentication.options = Object.assign(
      sqlConfig.dialectOptions.options.authentication.options,
      authenticationWindows
    );
  }

  //this manual configuration worked
  // let sqlConfig = {
  //   host: 'theserver.fqdm',
  //   username: 'theusername',
  //   password: 'thepassword',
  //   database: 'thedatabasename',
  //   dialect: 'mssql',
  //   dialectOptions: {
  //     options: {
  //       instanceName: 'theinstancename',
  //     },
  //   },
  // };

  //fastify.log.debug(JSON.stringify(sqlConfig, null, 2));

  //****************
  //**  These modifications to sqlConfig did not work becase sqlConfig is immutable coming from config.get().
  //**  skipping for now...
  //****************
  // Base the database pool size on the UV_THREADPOOL_SIZE var if defined or the # of cpu cores if not defined.
  // Minimum will default to zero or the defined threadPoolSize.
  // Maximum is set to twice the size of threadPoolSize.
  const OS = require('os');
  const threadPoolSize = process.env.UV_THREADPOOL_SIZE
    ? parseInt(process.env.UV_THREADPOOL_SIZE, 10)
    : OS.cpus().length;

  sqlConfig.pool.min = process.env.DB_POOL_MIN ? parseInt(process.env.DB_POOL_MIN) : 0;
  sqlConfig.pool.min = sqlConfig.pool.min > threadPoolSize ? threadPoolSize : sqlConfig.pool.min;
  sqlConfig.pool.max = sqlConfig.pool.min ? sqlConfig.pool.min * 2 : threadPoolSize * 2;

  // Set idle timeout for connections in connection pool
  // If not set or set to less than 30 seconds, then set to 30 seconds
  if (sqlConfig.pool.idle) {
    sqlConfig.pool.idle = sqlConfig.pool.idle < 30000 ? 30000 : sqlConfig.pool.idle;
  } else {
    sqlConfig.pool.idle = 30000;
  }

  // Create connection
  const connInfo = `MS-SQL server for (${sqlConfig.database}) database at: ${sqlConfig.host}`;

  let dbMssql = new Sequelize(sqlConfig);

  //need to externalize the tableName?
  const DocUpload = dbMssql.define(
    'DocUpload',
    {},
    {
      tableName: 'DocUpload',
    }
  );

  const Episode = dbMssql.define(
    'Episode',
    {},
    {
      tableName: 'Episode',
    }
  );

  const StaffAssignment = dbMssql.define(
    'StaffAssignment',
    {},
    {
      tableName: 'StaffAssignment',
      timestamps: false,
    }
  );

  fastify.decorate('mssqlClient', {
    clientMssql: dbMssql,
    models: { DocUpload: DocUpload, Episode: Episode, StaffAssignment: StaffAssignment },
  });

  // Connection test - perform a fast server query
  let mssql = {
    connected: false,
    connectionTimeoutMS: 5000,
    heartbeatTimeoutMS: process.env.DB_HEARTBEAT_SECS * 1000,
  };

  // Test connection by sending a fast server query
  const connTestInterval = setInterval(() => {
    if (!mssql.connected) {
      // Test if connected
      dbMssql
        .authenticate()
        .then(() => {
          if (process.env.NODE_ENV === 'production') {
            console.log(`Successfully connected to ${connInfo}`);
          } else {
            console.log(`Successfully connected to ${connInfo}`);
          }
          mssql.connected = true;
          // Emit an event to notify listeners that the datbase is ready for use

          console.log('mssql_sequelize_ready');
          // Stop the interval upon successful connection test
          clearInterval(connTestInterval);
        })
        .catch((error) => {
          // Terminate if the initial connection fails
          console.error(`Connection error at ${connInfo} - ${error}`);
          console.error(JSON.stringify(sqlConfig));
          mssql.connected = false;
          process.exit(1);
        });
    }
  }, mssql.connectionTimeoutMS);
});
