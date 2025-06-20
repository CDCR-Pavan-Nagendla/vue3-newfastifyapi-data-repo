'use strict';

//this  converts an api result obj with rows to a proper JSON object to add to final return obj
const getJSON = function (dataObj) {
  let jsonObj = [];
  if (dataObj && (dataObj.rows !== undefined || Array.isArray(dataObj))) {
    if (dataObj.rows && Array.isArray(dataObj.rows)) {
      const jsonObjects = dataObj.rows.map((data) => ({ ...data }));
      jsonObj = jsonObjects;
    } else if (Array.isArray(dataObj)) {
      const jsonObjects = dataObj.map((data) => ({ ...data }));
      jsonObj = jsonObjects;
    }
  }
  return jsonObj;
};

module.exports = {
  getJSON,
};
