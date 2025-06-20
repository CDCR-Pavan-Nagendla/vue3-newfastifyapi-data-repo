//'use strict';
function sqlBuildWhere(localFilters) {
  let tmpWhere = '';

  localFilters
    .filter((obj) => Object.entries(obj)[0][1] != '')
    .forEach((key, idx, array) => {
      tmpWhere += idx === 0 ? ' WHERE ' : '';

      let columnValue = Object.entries(key)[0][1];

      if (columnValue) {
        let columnName = Object.entries(key)[0][0];
        let dataType = Object.entries(key)[2][1];
        let op = Object.entries(key)[1][1];

        switch (dataType) {
          case 'str':
            //
            //tmpWhere +=  op + "'" + columnValue.toUpperCase() + "'";
            tmpWhere += ` upper(${columnName}) ${op} '${columnValue.toUpperCase()}'`;
            break;
          case 'to_char':
            // tmpWhere += ' ' + op + ' to_char(' + columnValue.toUpperCase() + ')';
            tmpWhere += ` upper(${columnName}) ${op} to_char(' ${columnValue.toUpperCase()} ')`;
            break;
          case 'like':
            //tmpWhere += ' ' + op + " '" + columnValue.toUpperCase() + "'";
            tmpWhere += ` upper(${columnName}) ${op} '${columnValue.toUpperCase()}%'`;
            break;
          case 'num':
            //tmpWhere += op + columnValue;
            tmpWhere += ` ${columnName} ${op} ${columnValue} `;
            break;
          case 'date':
            //TODO:  verify date format is YYYY-MM-DD
            //tmpWhere += op + "to_date('" + columnValue + "', 'YYYY-MM-DD')";
            tmpWhere += ` ${columnName} ${op} '${columnValue}'`;
            break;
          case 'in':
            //TODO: need to test value list, check if numbers or strings
            //tmpWhere += ' ' + op + ' (' + columnValue.toUpperCase + ')'; //TODO:finish
            tmpWhere += ` ${columnName} ${op} (${columnValue.map((item) => `'${item}'`)})`;
            break;
          default:
          //TODO:  need default code?
          // tmpWhere += op + columnName;
        }
        tmpWhere += idx < array.length - 1 ? ' AND \n' : '';
      }
    });

  return tmpWhere;
}

function sqlBuildWhereSupervisor(filterParamArray, jsonFilterSchema, apiMapName) {
  let tmpWhere = '';
  let filteredSchema;

  let defaultSchemaCols = jsonFilterSchema.filter((obj) => Object.values(obj)[0].length > 0);

  if ((!filterParamArray || filterParamArray.length === 0) && defaultSchemaCols.length === 0) {
    throw new Error(
      'sqlBuildWhere(x,y,z) Error- filterParamArray or jsonFilterSchema with a default filter required. No WHERE clause can be generated.'
    );
  }

  if (!jsonFilterSchema) {
    throw new Error('sqlBuildWhere(x,y,z) Error- jsonFilterSchema required.');
  }

  if (!apiMapName) {
    throw new Error('sqlBuildWhere(x,y,z) Error- apiMapName is required.');
  }

  const translator = apiMapName;

  if (!filterParamArray) {
    //if there are no filters sent from the UI, then no need to loop through all of the schema,
    //just get the columns with default values.
    filterParamArray = [{}];
    filteredSchema = defaultSchemaCols;
  } else {
    filteredSchema = jsonFilterSchema;
  }

  filteredSchema.forEach((schemaCol, idx, array) => {
    const filterColumnFound = filterParamArray.filter((cols) => Object.keys(cols)[0] == Object.keys(schemaCol)[0]);

    tmpWhere += idx === 0 ? ' WHERE ' : '';

    let isSchemaDefaultValue = Object.values(schemaCol)[0].length > 0;

    //check for default value being passed from shema and same column NOT passed in query param.
    if (isSchemaDefaultValue && filterColumnFound.length === 0) {
      let columnName = translator.get(Object.keys(schemaCol)[0]);
      let columnValue = Object.values(schemaCol)[0];
      let dataType = Object.entries(schemaCol)[2][1];
      let op = Object.entries(schemaCol)[1][1];

      tmpWhere += buildWhereString(columnName, columnValue, dataType, op);
    } else if (filterColumnFound.length > 0) {
      filterColumnFound.forEach((filterCol, idx, array) => {
        let columnName = translator.get(Object.keys(filterCol)[0]);
        let columnValue = Object.values(filterCol)[0];
        let dataType = Object.entries(schemaCol)[2][1];
        let op = Object.values(filterCol)[1] || Object.entries(schemaCol)[1][1];

        tmpWhere += buildWhereString(columnName, columnValue, dataType, op);

        tmpWhere += idx < array.length - 1 ? ' AND \n' : '';
      });
    }

    tmpWhere += idx < array.length - 1 && (isSchemaDefaultValue || filterColumnFound.length > 0) ? ' AND \n' : '';
  });

  return tmpWhere;
}

function buildWhereString(columnName, columnValue, dataType, op) {
  let tmpWhere = ' ';

  tmpWhere += columnName;
  switch (dataType) {
    case 'str':
      //
      tmpWhere += op + "'" + columnValue + "'";
      break;
    case 'to_char':
      //
      tmpWhere += ' ' + op + ' to_char(' + columnValue + ')';
      break;
    case 'like':
      tmpWhere += ' ' + op + " '" + columnValue + "$'";
      break;
    case 'num':
      //
      tmpWhere += op + columnValue;
      break;
    case 'date':
      //TODO:  verify date format is YYYY-MM-DD
      tmpWhere += op + "to_date('" + columnValue + "', 'YYYY-MM-DD')";
      break;
    case 'in':
      //TODO: need to test value list, check if numbers or strings
      tmpWhere += ' ' + op + ' (' + columnValue + ')'; //TODO:finish
      break;
    default:
    //TODO:  need default code?
    // tmpWhere += op + columnName;
  }

  return tmpWhere;
}

function sqlBuildSort(localSort) {
  //filter and sort for where there is a sort order in ascending order
  let tmpSort = '';

  localSort
    .filter((obj) => Object.entries(obj)[0][1] != '')
    .sort((a, b) => a.order - b.order)
    .forEach((key, idx, array) => {
      tmpSort += idx === 0 ? ' ORDER BY ' : '';
      tmpSort += Object.keys(key)[0] + ' ' + Object.values(key)[0];
      tmpSort += idx < array.length - 1 ? ',\n' : '';
    });
  return tmpSort;
}

function sqlBuildSortSupervisor(sortParamArray, jsonSortSchema, apiMapName) {
  //if there is a query parameter for sort then filter it against the schema obj
  //if there is no sort passed in, then use the defaults configured in the jsonSortSchema
  let tmpSortString = ' ORDER BY ';

  const translator = apiMapName;
  let tmpArray = [];
  //
  if (sortParamArray) {
    sortArray = sortParamArray.filter((obj1) =>
      jsonSortSchema.some((obj2) => Object.keys(obj1)[0] === Object.keys(obj2)[0])
    );
  } else {
    sortArray = jsonSortSchema
      .filter((obj) => obj[Object.keys(obj)[0]])
      .map((obj) => ({ [Object.keys(obj)[0]]: obj[Object.keys(obj)[0]] }));
  }

  sortArray.forEach((colObj, idx, array) => {
    let columnName = translator.get(Object.keys(colObj)[0]);
    let sortDirValue = Object.values(colObj)[0];

    tmpSortString += columnName + ' ' + sortDirValue;
    tmpSortString += idx < array.length - 1 ? ',' : '';
  });

  return tmpSortString;
}

module.exports = {
  sqlBuildWhere,
  sqlBuildWhereSupervisor,
  sqlBuildSort,
  sqlBuildSortSupervisor,
};
