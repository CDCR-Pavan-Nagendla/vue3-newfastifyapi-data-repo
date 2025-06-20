'use strict';

/**
 * Formats the input time to HH:MM:SS.
 * If the input time is HH:MM, :SS will be appended to the
 * time and returned.  Empty time will be returned as empty string.
 *  @param {string} time - The input time in HH:MM:SS or HH:MM format or undefined or empty.
 *  @returns {string} The time formatted to HH:MM:SS.
 */
function now() {
  return new Date().toLocaleString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatTime(time) {
  const time_HMS_Regex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/;
  const time_HM_Regex = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  if (time_HMS_Regex.test(time)) {
    return time;
  } else if (time_HM_Regex.test(time)) {
    let newTime = time.concat(':00');
    return newTime;
  } else if (!time || time === '') {
    return '';
  } else {
    throw new Error(`Invalid time format:'${time}'`);
  }
}

function formatSOMSDate(date, withslashes = false) {
  if (withslashes) {
    if (date === '' || !date || date === '01/01/1000') {
      return null;
    }

    let retdate = null;
    const dateParts = date.split('-');
    // Check if there are at least 3 parts to the date (year, month, day)
    if (dateParts.length > 2) {
      // if date looks like this: 2022-10-04
      if (dateParts[0].length === 4) {
        retdate = new Date(date)
          .toLocaleString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric', timeZone: 'UTC' })
          .split(',')[0];
      }
      // if date looks like this: 05-SEP-07
      else if (dateParts[1].length === 3) {
        let day = Number.parseInt(dateParts[0]);
        let monthIndex = 0;

        let year = Number.parseInt(dateParts[2]);
        // Y2K adjustment.
        if (year < 1970) {
          year += 2000;
        } else {
          year += 1900;
        }

        switch (dateParts[1].toUpperCase()) {
          case 'JAN':
            monthIndex = 0;
            break;
          case 'FEB':
            monthIndex = 1;
            break;
          case 'MAR':
            monthIndex = 2;
            break;
          case 'APR':
            monthIndex = 3;
            break;
          case 'MAY':
            monthIndex = 4;
            break;
          case 'JUN':
            monthIndex = 5;
            break;
          case 'JUL':
            monthIndex = 6;
            break;
          case 'AUG':
            monthIndex = 7;
            break;
          case 'SEP':
            monthIndex = 8;
            break;
          case 'OCT':
            monthIndex = 9;
            break;
          case 'NOV':
            monthIndex = 10;
            break;
          case 'DEC':
            monthIndex = 11;
            break;
          default:
            monthIndex = 0;
            break;
        }

        retdate = new Date(year, monthIndex, day)
          .toLocaleString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric', timeZone: 'UTC' })
          .split(',')[0];
      }
    }
    return retdate;
  } else {
    return date === '' || date === '01/01/1000' ? null : new Date(date).toISOString().split('T')[0];
  }
}

module.exports = { now, formatSOMSDate, formatTime };
