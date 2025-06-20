'use strict';

const { promise } = require('zod');

const somsModule = 'bhr';
const fullServiceName = __dirname.replaceAll('\\', '/').split('/');
const serviceVersion = fullServiceName[fullServiceName.length - 2];
const serviceName = fullServiceName[fullServiceName.length - 1];

module.exports = async function (fastify, opts) {
  fastify.post('/', async function (request, reply) {
    const uri = `${somsModule}/${serviceVersion}/${serviceName}`;

    // Format SOMS payload
    const { body } = request;
    request.body = {
      offenderId: body.offenderId,
      effectiveDate: new Date(body.effectiveDate).toLocaleString('en-US', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }),
      treatmentType: body.treatmentType.value,
      treatmentSource: 'B',
      treatmentIdentifier: body.treatmentIdentifier.value,
      treatmentComment: body.treatmentComment,
    };
    const data = await fastify.somsPost(request, reply, uri);
    return data;
  });

  // Get the dropdown values for the treatment assessment
  fastify.get('/', async function (request, reply) {
    const { limit = fastify.pagination.max1000, skip = 0 } = request.query;
    const pageLimit = Math.min(fastify.pagination.max1000, limit);
    const pageSkip = skip;

    const formattedResp = {
      total: 0,
      limit: pageLimit,
      skip: pageSkip,
      data: [],
    };

    const treatmentTypeSQL = `
      Select
          *
      from CODEVALUEDESC c
      where c.DATANAME = 'treatmentType'
      `;
    const asamSQL = `
      Select
          *
      from CODEVALUEDESC c
      where c.DATANAME = 'mccASAMid'
      `;
    const matSQL = `
      Select
          *
      from CODEVALUEDESC c
      where c.DATANAME = 'mccMATid'
      `;
    const mentalHealthSQL = `
      Select
          *
      from CODEVALUEDESC c
      where c.DATANAME = 'MHTRMTNEED'
      `;

    let connection;
    const resultsArry = [];
    try {
      connection = await fastify.oracle.getConnection();

      resultsArry.push(await connection.execute(treatmentTypeSQL));
      resultsArry.push(await connection.execute(asamSQL));
      resultsArry.push(await connection.execute(matSQL));
      resultsArry.push(await connection.execute(mentalHealthSQL));

      const [treatmentType, asam, mat, mentalHealth] = await Promise.all(resultsArry);
      formattedResp.data = {
        treatmentType: treatmentType.rows,
        asam: asam.rows,
        mat: mat.rows,
        mentalHealth: mentalHealth.rows,
      };
    } catch (error) {
      request.log.error(error, 'api log');
      return reply.status(400).send({ message: error.message });
    } finally {
      if (connection) await connection.close();
    }

    return formattedResp;
  });
};
