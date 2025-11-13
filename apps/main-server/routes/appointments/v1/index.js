'use strict';
const { log } = require('console');
const { StatusCodes } = require('http-status-codes');

module.exports = async function (fastify, opts) {
  fastify.get('/:StaffID', async function (request, reply) {
    const { StaffID } = request.params;
    const skip = 0;
    const limit = 10;
    console.log(StaffID);

    const SQL = `
    DECLARE @StaffID int = '1427'

    DECLARE @skip int = '10'
    DECLARE @limit int = '10'

    SELECT
      (SELECT name FROM [dbo].[fn_GetUserName](a1.ActionBy)) ActionBy,
      dbo.fnGetComplexDesc(ISNULL(a1.ComplexId, 0)) as ApptOffice,
      CONVERT(DATE, a1.StartDate) as ApptDate,
      CAST(FORMAT(a1.StartDate, 'hh:mm tt') AS VARCHAR(20)) as StartTime,
      CAST(FORMAT(a1.EndDate, 'hh:mm tt') AS VARCHAR(20)) as EndTime,
      D.EvtTShortDescr as Type,
      CASE
          WHEN a1.StatusId = 3 THEN 'Canceled'
          WHEN a1.StatusId = 5 THEN 'Excused'
          ELSE
              CASE t4.ClientEventStatus
                  WHEN 1 THEN 'Absent'
                  WHEN 2 THEN 'Pending'
                  WHEN 3 THEN 'Present'
                  WHEN 4 THEN 'Excused'
                  WHEN 5 THEN 'Canceled'
                  WHEN 6 THEN 'Pending'
                  ELSE 'Pending'
              END
      END as Attend,
      CASE WHEN a1.IsCompleted = 1 THEN 'Completed'
           WHEN a1.ActionStatus = 10 THEN 'Deleted'
           ELSE
              CASE WHEN DATEDIFF(day, a1.StartDate, GETDATE()) < 0 THEN
                  CASE WHEN a1.StatusId = 3 THEN 'Canceled'
                       WHEN a1.StatusId = 5 THEN 'Excused'
                       ELSE 'Pending' END
              ELSE
                  CASE WHEN a1.StatusId = 1 THEN 'Absent'
                       WHEN a1.StatusId = 3 THEN 'Canceled'
                       WHEN a1.StatusId = 4 THEN 'Present'
                       WHEN a1.StatusId = 5 THEN 'Excused'
                       WHEN a1.StatusId = 6 THEN 'Case MGMT'
                       ELSE 'Due' END
              END
      END as Progress
  FROM Appointment a1
      INNER JOIN AppointmentTrace a2 ON a1.AppointmentID = a2.AppointmentID
      INNER JOIN (SELECT DISTINCT AppointmentID FROM AppointmentWithStaff) a3 ON a1.AppointmentID = a3.AppointmentID
      INNER JOIN tlkpAppointmentType D ON a1.TypeID = D.ID
      INNER JOIN AppointmentWithClient t4 ON a1.AppointmentID = t4.AppointmentID
      INNER JOIN Episode e ON t4.EpisodeID = e.EpisodeID
  WHERE a1.ActionStatus <> 10
	  AND e.CDCRNum = cdcrNum
  ORDER BY a1.StartDate desc
   OFFSET @skip ROWS FETCH NEXT @limit ROWS ONLY;
    `;

    try {
      // Call the stored procedure with parameter
      const results = await fastify.mssqlClient.clientMssql.query(SQL);

      // results is usually an array of rows depending on DB
      return reply.send({ data: results });
    } catch (err) {
      console.error(err);
      fastify.log.error(err);
      return reply.status(500).send({ error: 'Failed to call stored procedure' });
    }
  });
};
