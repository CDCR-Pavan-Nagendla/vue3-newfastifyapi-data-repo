const process = require('process');
const fileName = process.argv[2] || '';
const whatVarToCheck = process.argv[3] || '';

if (!fileName) {
  console.error('Missing filename argument');
  process.exit(1);
}

if (!whatVarToCheck) {
  console.error(
    'Missing variable to check for.  To pass multiple strings, pass in a list semicolon; delimitered and wrapped in quotes'
  );
  console.error('example node test.js ./.env "SOMS_ORACLE_USER;SOMS_ORACLE_PASSWORD"');
  process.exit(1);
}

try {
  const data = require('fs').readFileSync(fileName, { encoding: 'utf8', flag: 'r' });
  const removeEmptyLines = (str) => {
    const retval = str
      .split(/\r?\n/)
      .filter((line) => {
        if (line.trim() !== '') {
          if (line.startsWith('#')) {
            return false;
          }
        }
        return true;
      })
      .join('\n');
    return retval.trim();
  };

  const keyValuesToObject = (str) => {
    const output = {};
    str.split(/\r?\n/).forEach((v, i) => {
      const [key, value] = v.split(RegExp(/=(.*)/));
      output[key] = value; // This will overwrite duplicate values.  Last one in the file wins
    });
    return output;
  };
  const newData = keyValuesToObject(removeEmptyLines(data));
  // console.log(newData);
  if (!newData) {
    console.error('No variables found in file');
    process.exit(1);
  }

  let notFound = false;
  whatVarToCheck.split(';').forEach((value, i) => {
    const variableToFind = value.trim();
    // console.log(`Looking for ${variableToFind}`);
    if (!newData[variableToFind]) {
      console.error(`Variable ${variableToFind} Not found in file ${fileName}`);
      notFound = true;
    }
    // console.log(`Value of ${newData[variableToFind]} found for variable ${variableToFind}`);
  });
  if (notFound) {
    process.exit(1);
  }

  process.exit(0);
} catch (e) {
  // console.error('caught error', e);
  process.exit(1);
}
