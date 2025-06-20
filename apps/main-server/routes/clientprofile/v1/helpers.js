'use strict';
const { sqlBuildWhere, sqlBuildSort } = require('../../../lib/sqlHelper.js');

function validateFilters(filter, qsParams, request) {
  //NOTE:  this updates the global qsParams.filterParams object with values from the querystring filter obj.
  //process query parameters for where and sort clauses
  //passes values from querystring to local qsParams.filter object
  if (!filter) {
    return;
  }
  let filterParam = {};
  try {
    filterParam = JSON.parse(filter);
    let x = 1;
  } catch (error) {
    throw new Error('There was JSON.parse error on the filter querystring.');
  }

  Object.entries(filterParam).forEach((key, idx) => {
    const filterParameter = key[1];
    const _key = Object.keys(filterParameter)[0];
    const _val = Object.values(filterParameter)[0];

    if (_val) {
      let filterObj = qsParams.filterParams.find((o) => Object.entries(o).some(([k, value]) => k === _key));
      //if there is a matching filter object for the querystring parameter, then apply it.
      if (filterObj) {
        //  If passing an operatator('op') object from the client in the querystring 'filter' object, then apply the operator,
        //  otherwise it will use the default specified in the qs_params object.
        //TODO: Test this with custom operator.
        if (findKeyValue(_key, 'op')) {
          Object.assign(filterObj, filterParameter);
        } else {
          filterObj[_key] = _val;
        }
      } else {
        //if there is a filter querystring parameter that does not have a matching local filer object, go here.
        //TODO: do nothing, or throw if an error should be returned.
        request.log.debug(`no entry found for param ${_key}`);
      }
    }
  });
}

function validateSort(sort, qsParams, request) {
  //NOTE:  this updates the global qsParams.sortParams object with values from the querystring sort obj.
  //Assigns column sorting querystring paramter values to the local filter object, qsParams.sort.

  if (!request.query.sort) {
    return;
  }
  let sortParam;
  try {
    sortParam = JSON.parse(sort);
  } catch (error) {
    throw new Error('There was JSON.parse error on the sort querystring.');
  }

  Object.entries(sortParam).forEach((key, idx) => {
    const _key = Object.values(key)[0];
    const _val = Object.values(key)[1];
    const sortObj = qsParams.sortParams.find((o) => Object.entries(o).some(([k, value]) => k === _key));
    //if there is a matching sort object for the querystring parameter, then apply it.
    if (sortObj) {
      sortObj[_key] = _val;
      sortObj['order'] = idx;
    } else {
      //if there is a sort querystring parameter that does not have a matching local sort object, go here.
      //TODO: do nothing, or throw if an error should be returned.
      request.log.debug(`validateSort - no entry found for param ${_key}`);
    }
  });
}

function getSQLResultsQuery(sqlResultSelect, sqlPagination, oFilter, oSort) {
  //oFilter takes the qsParams.filterParams object
  //oSort takes the qsParams.sortParams
  let _sql = sqlResultSelect;
  _sql += sqlBuildWhere(oFilter);
  _sql += sqlBuildSort(oSort);
  _sql += sqlPagination;

  return _sql;
}

function getSqlCountQuery(sqlCountSelect, oFilter) {
  //ofilter takes the qsParams.filterParams object.
  //this is used for the record total count.
  let _sql = sqlCountSelect;
  _sql += sqlBuildWhere(oFilter);

  return _sql;
}

//pass in object and keyname and it will return the value.
function findKeyValue(obj, key) {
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

function getSearchQuery(oFilter, oSort, skip, limit) {
  let sqlWhere;
  let sqlSort;

  try {
    sqlWhere = sqlBuildWhere(oFilter);
    sqlSort = sqlBuildSort(oSort);
  } catch (error) {
    console.log('Error: route/clientprofile/v1/helpers.js getSearchQuery()', error);
  }

  const sqlPaging = ` OFFSET ${skip} ROWS FETCH NEXT ${limit} ROWS ONLY`;

  const sqlStatement = ` WITH resultsCTE as (
    Select JSON_ARRAYAGG(
        JSON_OBJECT('pid' is offenderId
                returning clob)${sqlSort} returning clob) as parolees
    from (
        Select * from (
            Select
            offenderId,
            adcNumber as cdcNumber,
            clientFirstName as firstName,
            clientLastName  as lastName,
            TRIM(TRAILING ' ' from clientLastName || ', ' ||  clientFirstName || ' ' || clientMiddleName) as displayname,
            to_char(clientDateOfBirth, 'YYYY-MM-DD') as dob,
            supvStatus as statusCode,
            sts.codedescription as statusDesc,
            to_char(latestdischargeddate, 'YYYY-MM-DD') as dischargedDate,
            p.ppoffice as paroleUnit,
            p.ppofficerId as paroleAgent
            from clientProfile p
            join codevaluedesc sts on sts.codeValue = supvStatus and sts.dataName = 'SHSUPVSTAT'
            WHERE ((supvStatus = 'IA' and latestdischargeddate >= (sysdate - 365))
                or (supvStatus != 'IA')
            )
        )
        ${sqlWhere}
        ${sqlSort}
        ${sqlPaging}
       )
    ),
    countCTE as (
        Select JSON_OBJECT('count' is count(*) returning clob) as cnt
        FROM (
            Select
            p.adcNumber as cdcNumber,
            p.clientFirstName as firstName,
            p.clientLastName  as lastName,
            --TRIM(TRAILING ' ' from p.clientLastName || ', ' ||  p.clientFirstName || ' ' || p.clientMiddleName) as displayname,
            to_char(p.clientDateOfBirth, 'YYYY-MM-DD') as dob,
            p.supvStatus as statusCode,
            sts.codedescription as statusDesc,
            to_char(p.latestdischargeddate, 'YYYY-MM-DD') as dischargedDate,
            p.ppoffice as paroleUnit,
            p.ppofficerId as paroleAgent
            from clientProfile p
            join codevaluedesc sts on sts.codeValue = p.supvStatus and sts.dataName = 'SHSUPVSTAT'
            WHERE ((p.supvStatus = 'IA' and p.latestdischargeddate >= (sysdate - 365))
                or (p.supvStatus != 'IA')
            )
        )
        ${sqlWhere}
    )

    Select JSON_OBJECT(
                    'parolees' is (Select parolees from resultsCTE),
                    'count' is (Select cnt from countCTE) returning clob) as results
                    from dual
  `;

  const sqlStatement2 = ` WITH resultsCTE as (
  Select JSON_ARRAYAGG(
      JSON_OBJECT('cdcNumber' is cdcNumber,
              'firstName' is firstname,
              'lastName' is lastname,
              'dob' is dob,
              'statusCode' is statusCode,
              'statusDesc' is statusDesc,
              'dischargedDate' is case when to_char(dischargedDate) = '1000-01-01' then '' else dischargedDate end
              returning clob)${sqlSort} returning clob) as parolees
  from (
      Select * from (
          Select
          offenderId,
          adcNumber as cdcNumber,
          clientFirstName as firstName,
          clientLastName  as lastName,
          TRIM(TRAILING ' ' from clientLastName || ', ' ||  clientFirstName || ' ' || clientMiddleName) as displayname,
          to_char(clientDateOfBirth, 'YYYY-MM-DD') as dob,
          supvStatus as statusCode,
          sts.codedescription as statusDesc,
          to_char(latestdischargeddate, 'YYYY-MM-DD') as dischargedDate
          from clientProfile p
          join codevaluedesc sts on sts.codeValue = supvStatus and sts.dataName = 'SHSUPVSTAT'
          WHERE ((supvStatus = 'IA' and latestdischargeddate >= (sysdate - 365))
              or (supvStatus != 'IA')
          )
      )
      ${sqlWhere}
      ${sqlSort}
      ${sqlPaging}
     )
  ),
  countCTE as (
      Select JSON_OBJECT('count' is count(*) returning clob) as cnt
      FROM (
          Select
          p.adcNumber as cdcNumber,
          p.clientFirstName as firstName,
          p.clientLastName  as lastName,
          --TRIM(TRAILING ' ' from p.clientLastName || ', ' ||  p.clientFirstName || ' ' || p.clientMiddleName) as displayname,
          to_char(p.clientDateOfBirth, 'YYYY-MM-DD') as dob,
          p.supvStatus as statusCode,
          sts.codedescription as statusDesc,
          to_char(p.latestdischargeddate, 'YYYY-MM-DD') as dischargedDate
          from clientProfile p
          join codevaluedesc sts on sts.codeValue = p.supvStatus and sts.dataName = 'SHSUPVSTAT'
          WHERE ((p.supvStatus = 'IA' and p.latestdischargeddate >= (sysdate - 365))
              or (p.supvStatus != 'IA')
          )
      )
      ${sqlWhere}
  )

  Select JSON_OBJECT(
                  'parolees' is (Select parolees from resultsCTE),
                  'count' is (Select cnt from countCTE) returning clob) as results
                  from dual
`;

  return sqlStatement;
}

module.exports = {
  validateFilters,
  validateSort,
  //getSQLResultsQuery,
  getSqlCountQuery,
  findKeyValue,
  replaceKeyValue,
  getSearchQuery,
};
