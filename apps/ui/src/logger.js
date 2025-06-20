import { Logger } from 'tslog';

const isPROD = import.meta.env.PROD; // https://vitejs.dev/guide/env-and-mode.html

export const logLevels = Object.freeze({
  SILLY: 0,
  TRACE: 1,
  DEBUG: 2,
  INFO: 3,
  WARN: 4,
  ERROR: 5,
  FATAL: 6,
});

/**
 * Change this for whatever default Development level of debug you desire.
 * Production will force this to error.
 */
export const appLogLevel = isPROD ? logLevels.ERROR : logLevels.INFO; // Ensure production overrides the debug level

/*
	We know about this error https://github.com/fullstack-build/tslog/issues/222 ,
	but the correct line number is shown on the right side of the console log.
	https://tslog.js.org/#/?id=hidelogpositionforproduction-default-false
*/
const loggerConfig = {
  minLevel: appLogLevel, // Ensure production overrides the debug level
  prettyLogTimeZone: 'local',
  hideLogPositionForProduction: isPROD, // In production, turn off the location where the log came from
  type: isPROD ? 'json' : 'pretty',
  stylePrettyLogs: true,
  // https://nodejs.org/api/util.html#customizing-utilinspect-colors
  prettyLogStyles: {
    logLevelName: {
      '*': ['bold', 'black', 'bgWhiteBright', 'dim'],
      SILLY: ['bold', 'black'],
      TRACE: ['bold', 'magenta'],
      DEBUG: ['bold', 'green'],
      INFO: ['bold', 'blue'],
      WARN: ['bold', 'yellow'],
      ERROR: ['bold', 'red'],
      FATAL: ['bold', 'redBright'],
    },
    dateIsoStr: 'cyan',
    filePathWithLine: 'cyan',
    name: ['white', 'bold'],
    nameWithDelimiterPrefix: ['white', 'bold'],
    nameWithDelimiterSuffix: ['white', 'bold'],
    errorName: ['bold', 'bgRedBright', 'whiteBright'],
    fileName: ['yellow'],
    fileNameWithLine: 'white',
  },
};

export const logger = new Logger(loggerConfig);
