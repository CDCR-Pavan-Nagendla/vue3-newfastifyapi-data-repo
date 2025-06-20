const sortedResponse = function (obj) {
  if (typeof obj !== 'object' || obj === null) {
    return obj;
  }

  const sortedPairs = Object.entries(obj)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, value]) => {
      return Array.isArray(value) ?  {[key] : value} : { [key]: sortedResponse(value) };
    });

  const sortedObj = Object.assign({}, ...sortedPairs);

  return sortedObj;
};




function sort(data){

  if (typeof data !== 'object' || data === null) {
    return data;
  }
  if (Array.isArray(data)){
    return data.map(sort);
  }else{
    return Object.fromEntries(
      Object.entries(data).sort(([key1],[key2])=> key1.localeCompare(key2))
    );
  }
}

function findValueByKey(obj, key) {
  for (let prop in obj) {
    if (prop === key) {
      return obj[prop];
    } else if (typeof obj[prop] === 'object') {
      let value = findKeyValue(obj[prop], key);
      if (value !== undefined) {
        return value;
      }
    }
  }
}

//used to recurse a JSON object an search and replace by value.
//example , replace '1000-01-01' dates with ''
function replaceKeyValue(data, targetValue, replacementValue) {
  if (typeof data === 'object') {
    for (const key in data) {
      if (data[key] === targetValue) {
        data[key] = replacementValue;
      } else if (typeof data[key] === 'object') {
        replaceKeyValue(data[key], targetValue, replacementValue);
      }
    }
  } else if (data === targetValue) {
    data = replacementValue;
  }
  return data;
}

function findDropdownCodes(targetArray,codesToSearch){
  //used in facesheet.js, formatDisabilitySummary() and formatECNeeded() to read codes and return descriptions for output.
  //target array is JSON object hierarchy to the array you need, e.g.: dropdownLists.addresses.addressTypeCode
  //codes to search is the string array of codes you want to match on. e.g. : ["M","T"]
  //returns an object array of objects from the array [{code:"M", desc:"Mailing"}]
  //['DPO', 'DNH', '', '', '']
  if(!codesToSearch){
    return [];
  }
 // if(!targetArray || !Array.isArray(targetArray) || !codesToSearch || !Array.isArray(codesToSearch)){
  if(!targetArray || !Array.isArray(targetArray)){
    throw new Error("Error in function findMatchingDropdownCodes: invalid arguements provided.");
  }

  return targetArray.filter(option => codesToSearch.includes(option.code));

}

module.exports = {
  sortedResponse,
  replaceKeyValue,
  findValueByKey,
  sort,
  findDropdownCodes,
};