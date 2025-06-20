const { format, intervalToDuration, subMonths, startOfMonth, endOfMonth, add, sub } = require('date-fns');
/**
 * This module encapsulates the underlying date/time logic so the framework
 * and apps can use higher level functions to get/format/manipulate dates and times.
 * We currently use date-fns.js due to limitations with Date, but we will likely switch
 * to Temporal when ready.
 *
 * * IMPORTANT: No code outside this module should call Date() or use date-fns.js. This
 * * allows for today override logic for testing purposes.
 *
 * * If future functionality is missing from this module, add
 * * that functionality to this module vs directly coding in the app/framework.
 *
 */

// * NOTE: I'm keeping the date formatters from both the old template and PVDTS here
// * until we confirm which we want to use.
// TODO: Confirm date and time display default formats
const FMT_INTERNAL_DATE = 'yyyy-MM-dd';
const FMT_INTERNAL_DATETIME = `${FMT_INTERNAL_DATE} HH:mm:ss.SSS`;
const FMT_DISPLAY_DATE = 'MM/dd/yyyy'; // old template
// const FMT_DISPLAY_DATE_PVDTS = 'MMM dd yyyy';
const FMT_DISPLAY_TIME = 'HH:mm:ss'; // old template
// const FMT_DISPLAY_TIME_PVDTS = `hh:mm a`;
const FMT_DISPLAY_DATETIME = `${FMT_DISPLAY_DATE} ${FMT_DISPLAY_TIME}`;
const PLACEHOLDER_DATETIME_STR = '2000-01-01 00:00:00.000';
const MONTH_LABELS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

// * The following fns are lifted from PVDTS dateUtils.js * //

// provide mechanism to override today's date/time.
let _TODAY_OVERRIDE;

/**
 * Overrides today's date/time for testing purposes
 * @param {String} todayOverride - internal date/time string. Can be partial string
 */
function setTodayOverride(todayOverride) {
  _TODAY_OVERRIDE = todayOverride;
}

/**
 * Converts internal date/time string into Date object
 * @param {String} dateInternal - internal format, otherwise gets today/now if undefined
 * @returns javascript Date object based on the argument
 */
function _DateObj(dateInternal) {
  // if date not provided, get today/now - check for override
  let PAD = PLACEHOLDER_DATETIME_STR;
  if (!dateInternal && _TODAY_OVERRIDE) {
    dateInternal = _TODAY_OVERRIDE;
    PAD = format(new Date(), FMT_INTERNAL_DATETIME); // append current time if needed
  }

  // add missing time as needed
  if (dateInternal?.length && dateInternal.length >= FMT_INTERNAL_DATE.length) {
    const PAD_LEN = PAD.length;
    const len = PAD_LEN - dateInternal.length;
    if (len > 0) {
      dateInternal += PAD.substring(PAD_LEN - len, PAD_LEN);
    }
  }

  // Date() constructor needs FMT_INTERNAL_DATETIME format
  return dateInternal ? new Date(dateInternal) : new Date();
}

/**
 * Converts Date object to internal date/time string
 * @param {Date} dateObj - javascript Date object, or undefined for today/now
 * @param {*} dateFormat - the date-fns format string to use
 * @returns date/time as internal date/time string
 */
function _getInternal(dateObj, dateFormat) {
  if (!dateObj) dateObj = _DateObj();
  const dateInternal = format(dateObj, dateFormat);
  return dateInternal;
}

/**
 * Converts Date object to internal date string
 * @param {Date} dateObj - javascript Date object, or undefined for today
 * @returns date as internal format "yyyy-MM-dd"
 */
function getInternalDate(dateObj) {
  return _getInternal(dateObj, FMT_INTERNAL_DATE);
}

/**
 * Returns today's date as internal date string
 * @returns today as internal format "yyyy-MM-dd"
 */
function getInternalToday() {
  return getInternalDate();
}

/**
 * Converts Date object to internal date/time string
 * @param {Date} dateObj - javascript Date object, or undefined for now
 * @returns date/time as internal format "yyyy-MM-dd HH:mm:ss.SSS"
 */
function getInternalDateTime(dateObj) {
  return _getInternal(dateObj, FMT_INTERNAL_DATETIME);
}

/**
 * Returns current date/time as internal date/time string
 * @returns now as internal format "yyyy-MM-dd HH:mm:ss.SSS"
 */
function getInternalNow() {
  return getInternalDateTime();
}

/**
 * Converts internal date string to displayable string
 * @param {String} dateInternal - internal date string
 * @param {String} dateFormat = defaults to "MMM dd yyyy"
 * @returns date as displayable format, undefined if invalid input
 */
function getDisplayDate(dateInternal, dateFormat = FMT_DISPLAY_DATE) {
  return getDisplayDateTime(dateInternal, dateFormat);
}

/**
 * Converts internal date/time string to displayable string
 * @param {String} dateInternal - internal date/time string
 * @param {String} dateFormat = defaults to "MMM dd yyyy hh:mm a"
 * @returns date/time as displayable format
 */
function getDisplayDateTime(dateInternal, dateFormat = FMT_DISPLAY_DATETIME) {
  if (!dateInternal) return undefined;
  const dateObj = getDateObj(dateInternal);
  const dateFmt = format(dateObj, dateFormat);
  // console.log(`getDisplayDateTime=${dateFmt}`, {
  //   dateFormat,
  //   dateInternal,
  //   dateObj,
  // });
  return dateFmt;
}

/**
 * Converts internal time string to displayable string
 * @param {String} dateInternal - internal date/time string
 * @param {String} dateFormat = defaults to "hh:mm a"
 * @returns time as displayable format
 */
function getDisplayTime(dateInternal, dateFormat = FMT_DISPLAY_TIME) {
  return getDisplayDateTime(dateInternal, dateFormat);
}

/**
 * Converts internal date/time string to javascript Date object
 * @param {String} dateInternal - date/time internal string
 * @returns javascript Date object, set to now if argument not valid
 */
function getDateObj(dateInternal) {
  return _DateObj(dateInternal);
}

/**
 * Encapsulates Date.now() and applies any offsets
 * @param {Object} { days, hours, minutes, seconds, ms } - optional +/- numbers used to offset as needed
 * @returns # milliseconds from epoch plus/minus any offsets
 */
function getElapsedMS({ days, hours, minutes, seconds, ms } = {}) {
  const MS_PER_SECOND = 1000;
  const MS_PER_MINUTE = 60 * MS_PER_SECOND;
  const MS_PER_HOUR = 60 * MS_PER_MINUTE;
  const MS_PER_DAY = 24 * MS_PER_HOUR;

  if (days) ms = days * MS_PER_DAY + (ms || 0);
  if (hours) ms = hours * MS_PER_HOUR + (ms || 0);
  if (minutes) ms = minutes * MS_PER_MINUTE + (ms || 0);
  if (seconds) ms = seconds * MS_PER_SECOND + (ms || 0);
  return Date.now() + (ms || 0);
}

/**
 *
 * Duration for display in min:sec
 * @param {Number}
 * @returns # min:seconds string
 *
 */
function showDuration(ms) {
  const duration = intervalToDuration({ start: 0, end: ms });
  const minutes = duration.minutes + duration.hours * 60 + duration.days * 24 * 60;
  return `${minutes}:${String(duration.seconds).padStart(2, '0')}`;
}

/**
 *
 * Get date range from today through the past n - 1 whole months
 * @param {Number}
 * @param {String} # dateInternal from which we should calculate the range of whole months
 * @returns # eg [2024-10-01, 2024-12-31]
 *
 */
function getMonthsDateRange(months, targetDate) {
  if (!targetDate) targetDate = getInternalNow();
  const monthsAgo = subMonths(targetDate, months - 1);
  const endDate = endOfMonth(targetDate);
  const startDate = startOfMonth(monthsAgo);
  return [getInternalDate(startDate), getInternalDate(endDate)];
}

/**
 *
 * Get month number and label
 * @param {String} internalDate
 *
 */
function getMonthMeta(internalDate = getInternalToday()) {
  const moNum = internalDate.slice(5, 7);
  const year = internalDate.slice(0, 4);
  return {
    moNum,
    moLabel: MONTH_LABELS[parseInt(moNum) - 1],
    year,
  };
}

/**
 *
 * Get duration between dates
 * @param {String} dateInternal || @param {Obj} Date
 * @returns # { years, months, days, hours, minutes, seconds }
 *
 */
function getIntervalToDuration(startDate = getDateObj(), endDate = getDateObj()) {
  if (!(startDate instanceof Date)) startDate = getDateObj(startDate);
  if (!(endDate instanceof Date)) endDate = getDateObj(endDate);
  return intervalToDuration({
    start: startDate,
    end: endDate,
  });
}

/**
 *
 * Add a duration to a date
 * @param {Object} # start date as Date
 * @param {Object} # key of days, months, etc and value as number
 * @returns # future Date
 *
 */
function getAddedDate(fromDate = getDateObj(), duration) {
  return add(fromDate, duration);
}

/**
 *
 * Subtract a duration from a date
 * @param {Object} # start date as Date
 * @param {Object} # key of days, months, etc and value as number
 * @returns # past Date
 *
 */
function getSubtractedDate(fromDate = getDateObj(), duration) {
  return sub(fromDate, duration);
}

module.exports = {
  MONTH_LABELS,
  setTodayOverride,
  getInternalToday,
  getInternalNow,
  getInternalDate,
  getInternalDateTime,
  getDisplayDate,
  getDisplayDateTime,
  getDisplayTime,
  getDateObj,
  getElapsedMS,
  showDuration,
  getMonthsDateRange,
  getMonthMeta,
  getIntervalToDuration,
  getAddedDate,
  getSubtractedDate,
};
