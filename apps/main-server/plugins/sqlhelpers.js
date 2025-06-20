'use strict';
/*
 * Utility to read SQL queries from files synchronously.
 *
 * The SQL file should be placed in the /sql sub-directory of the service it
 * belongs to.
 *
 * After the SQL is read it is cleaned up by removing line comments and
 * trimming white space. If the first line is a line comment it is not
 * removed. The idea is that it should contain the file name of the query
 * so it can be easily identified in the oracle SQL monitoring tools.
 *
 * SQL files can contain either common ? variable markers or oracle :var bind
 * variables. Oracle bind variables are preferred for compatibility with
 * SQL Developer and will be automatically converted to the common ?
 * variable markers.
 *
 * Logging of the file contents is determined by the NODE_ENV and DEBUG
 * environment variables as is done throughout the app.
 *
 * Usage example:
 *
 * Place the following code in the global section of the service's .query.js class
 * for each SQL file you would like to read.
 *
 * let arySqlFiles = [
 *  'people',
 *  'cats',
 *  'dogs',
 * };
 * let aryQueries = readSQLFiles(__dirname+'/sql/', arySqlFiles);
 *
 */
const fp = require('fastify-plugin');
const path = require('path');
const fs = require('fs');

let fastifyInstance;

/**
 * Read all files in the given SQL file array and
 * return an array of SQL queries
 *
 * @param {*} servicePath
 * @param {*} arySqlFiles
 * @param {*} convertBindings
 * @returns
 */
const readSQLFiles = function (servicePath, arySqlFiles, convertBindings = true) {
  let aryQueries = [];

  //
  // If there are no files to read return an empty array
  //
  if (!Array.isArray(arySqlFiles) || arySqlFiles.length < 1) {
    return aryQueries;
  }

  //
  // Read each file and add it to the array
  //
  try {
    arySqlFiles.forEach((sqlFile) => {
      aryQueries[sqlFile] = readSQLFile(servicePath, sqlFile, convertBindings);
    });
  } catch (ex) {
    fastifyInstance.log.error(ex);
    throw ex;
  }

  return aryQueries;
};

/**
 * Read an SQL query file and return the contents to the caller
 *
 * @param {*} servicePath
 * @param {*} sqlFileName
 * @param {*} convertBindings
 * @returns
 */
const readSQLFile = function (servicePath, sqlFileName, convertBindings) {
  if (!sqlFileName.endsWith('.sql')) {
    sqlFileName += '.sql';
  }
  const fileName = path.join(servicePath, sqlFileName);
  let cleanQuery;
  let cleanError = false;

  //
  // Read the file
  //
  try {
    let data = fs.readFileSync(fileName);

    // fastifyInstance.log.trace(`readSQLFile: Reading SQL query from file: ${fileName}`);
    //
    // Clean up the sql query and optionally convert the bindings
    //
    try {
      if (convertBindings) {
        cleanQuery = convertSQL(cleanSQL(data));
      } else {
        cleanQuery = cleanSQL(data);
      }

      // fastifyInstance.log.trace('%s', cleanQuery);
    } catch (ex2) {
      const errMsg = `readSQLFile: Error converting SQL file (${fileName}) - Error: ${ex2}`;
      fastifyInstance.log.error(errMsg);
      cleanError = true;
      throw ex2;
    }
  } catch (ex1) {
    if (!cleanError) {
      const errMsg = `readSQLFile: Error on read of SQL file (${fileName}) - Error: ${ex1}`;
      fastifyInstance.log.error(errMsg);
    }
    throw ex1;
  }

  return cleanQuery;
};

/**
 * Clean up the SQL query
 *
 * Remove comments (except the first line which should contain the SQL file name),
 * remove all blank lines and trim whitespace.
 *
 * @param {*} queryString
 * @returns
 */
const cleanSQL = function (queryString) {
  const lineArray = queryString.toString().split(/[\r\n]+/);
  let newQueryString = '';
  let line = '';

  for (let i = 0; i < lineArray.length; i++) {
    line = lineArray[i].toString().trim();

    if (i > 0 && line.substring(0, 2) !== '--' && line.length > 0) {
      newQueryString = newQueryString + line + '\n';
    } else if (i == 0) {
      newQueryString = newQueryString + line + '\n';
    }
  }

  // Get rid of the last semicolon if there is one.
  if (newQueryString.endsWith(';\n')) {
    newQueryString = newQueryString.slice(0, -2) + '\n';
  }
  return newQueryString;
};

/**
 * Convert the SQL query bindings
 *
 * Convert the query bound names (:name) to positional parameters (?).
 *
 * Note: This does not effect SQL line comments.
 *
 * @param {*} queryString
 * @returns
 */
const convertSQL = function (queryString) {
  // For the case ' :var'
  const searchRegExp1 = /([' '][:][A-Za-z0-9_-]+)/gim;
  const replaceWith1 = ' ?';

  // For the case func'(:var'
  const searchRegExp2 = /(['('][:][A-Za-z0-9_-]+)/gim;
  const replaceWith2 = '(?';

  const lineArray = queryString.toString().split(/[\r\n]+/);
  let newQueryString = '';
  let line = '';

  for (let i = 0; i < lineArray.length; i++) {
    line = lineArray[i].toString().trim();

    if (line.substring(0, 2) !== '--') {
      line = line.replace(searchRegExp1, replaceWith1);
      line = line.replace(searchRegExp2, replaceWith2);
    }

    newQueryString = newQueryString + line + '\n';
  }

  return newQueryString;
};

module.exports = fp(
  async function (fastify, opts) {
    fastifyInstance = fastify; // save a reference to the fastify instance so we can get to the logger
    const sqlhelpers = {
      convertSQL: convertSQL.bind(),
      cleanSQL: cleanSQL.bind(),
      readSQLFile: readSQLFile.bind(),
      readSQLFiles: readSQLFiles.bind(),
    };

    fastify.decorate('sqlhelpers', sqlhelpers);
  },
  {
    fastify: '>=4.0.0',
    name: 'fastify-sqlhelpers',
  }
);
