'use strict';
const { log } = require('console');
const { StatusCodes } = require('http-status-codes');

module.exports = async function (fastify, opts) {
  fastify.get('/:StaffID', async function (request, reply) {
    const { StaffID } = request.params;
    const skip = 0;
    const limit = 10;
    console.log(StaffID);

    const Search = `

    `;

    const SQL = `
    DECLARE @StaffID int = ${StaffID};
DECLARE @caseWorkerTypeID int = (SELECT CaseWorkerTypeId FROM dbo.[User] Where UserID =@StaffID);
DECLARE @skip int = ${skip};
DECLARE @limit int = ${limit};

WITH cte_nextAppt as (
  SELECT
    ac.EpisodeID,
    MIN(a.StartDate) AS NextAppointmentDate
  FROM Appointment a inner join AppointmentWithClient ac on a.AppointmentID = ac.AppointmentID
  WHERE a.StartDate > GETDATE()
  GROUP BY ac.EpisodeID
),
cte_lastCaseNote as (
  SELECT
    cn.EpisodeID,
    MAX(cn.DateAction) AS LastCaseNoteDate
  FROM CaseNote cn
  GROUP BY cn.EpisodeID
),
cte_lastAttendedAppt as (
  SELECT
    ac.EpisodeID,
    MAX(a.StartDate) AS LastAttendedAppointmentDate
  FROM Appointment a
  INNER JOIN AppointmentWithClient ac ON a.AppointmentID = ac.AppointmentID
  WHERE a.StatusID = 4
  GROUP BY ac.EpisodeID
)

SELECT
  s.EpisodeID,
  o.PID,
  e.CDCRNUm,
  o.LastName,
  o.FirstName,
  o.MiddleName,
  o.DOB,
  na.NextAppointmentDate,
  cn.LastCaseNoteDate,
  la.LastAttendedAppointmentDate,
  (CASE WHEN l.CaseClosureDate IS NULL AND l.CaseBankedDate IS NULL THEN 'ACTIVE'
        WHEN l.CaseClosureDate IS NOT NULL AND l.CaseBankedDate IS NULL THEN 'CLOSED'
        WHEN l.CaseClosureDate IS NULL AND l.CaseBankedDate IS NOT NULL THEN 'BANKED'
        ELSE '' END)CaseStatus
  FROM Episode e
   INNER JOIN (SELECT EpisodeID, ClientEpisodeID, StaffAssignmentID FROM EpisodeTrace WHERE IsLastOne =1 ) t ON e.EpisodeID = t.EpisodeID
   INNER JOIN dbo.StaffAssignment s ON e.EpisodeID = s.EpisodeID AND t.StaffAssignmentID = s.ID
   LEFT OUTER JOIN [dbo].[ClientEpisode] l ON e.EpisodeID = l.EpisodeID AND l.ClientEpisodeID =  t.ClientEpisodeID
   INNER JOIN Offender o on e.OffenderID = o.OffenderID
   LEFT OUTER JOIN dbo.tlkpLocation c on c.LocationID = ISNULL(e.ParoleLocationID,0)
   left outer join cte_nextAppt na on e.EpisodeID = na.EpisodeID
   left outer join cte_lastCaseNote cn on e.EpisodeID = cn.EpisodeID
   left outer join cte_lastAttendedAppt la on e.EpisodeID = la.EpisodeID
  WHERE ((@caseWorkerTypeID = 3  AND s.PsychiatristUserId = @StaffID) OR
    (@caseWorkerTypeID = 4  AND  s.PsychologistUserId = @StaffID) OR
    (@caseWorkerTypeID = 5  AND  s.SocialWorkerUserId = @StaffID)) and
        s.DateAction > DateAdd(Year, -10, GetDate())
  ORDER BY e.CDCRNum
  OFFSET @skip ROWS FETCH NEXT @limit ROWS ONLY;
  `;

    const SQL_Counts = `
    DECLARE @StaffID int = ${StaffID};
DECLARE @caseWorkerTypeID int = (SELECT CaseWorkerTypeId FROM dbo.[User] Where UserID =@StaffID);

WITH cte_nextAppt as (
  SELECT
    ac.EpisodeID,
    MIN(a.StartDate) AS NextAppointmentDate
  FROM Appointment a inner join AppointmentWithClient ac on a.AppointmentID = ac.AppointmentID
  WHERE a.StartDate > GETDATE()
  GROUP BY ac.EpisodeID
),
cte_lastCaseNote as (
  SELECT
    cn.EpisodeID,
    MAX(cn.DateAction) AS LastCaseNoteDate
  FROM CaseNote cn
  GROUP BY cn.EpisodeID
),
cte_lastAttendedAppt as (
  SELECT
    ac.EpisodeID,
    MAX(a.StartDate) AS LastAttendedAppointmentDate
  FROM Appointment a
  INNER JOIN AppointmentWithClient ac ON a.AppointmentID = ac.AppointmentID
  WHERE a.StatusID = 4
  GROUP BY ac.EpisodeID
)

SELECT
  (CASE WHEN l.CaseClosureDate IS NULL AND l.CaseBankedDate IS NULL THEN 'ACTIVE'
        WHEN l.CaseClosureDate IS NOT NULL AND l.CaseBankedDate IS NULL THEN 'CLOSED'
        WHEN l.CaseClosureDate IS NULL AND l.CaseBankedDate IS NOT NULL THEN 'BANKED'
        ELSE '' END) CaseStatus,
        COUNT (*) as Total
  FROM Episode e
   INNER JOIN (SELECT EpisodeID, ClientEpisodeID, StaffAssignmentID FROM EpisodeTrace WHERE IsLastOne =1 ) t ON e.EpisodeID = t.EpisodeID
   INNER JOIN dbo.StaffAssignment s ON e.EpisodeID = s.EpisodeID AND t.StaffAssignmentID = s.ID
   LEFT OUTER JOIN [dbo].[ClientEpisode] l ON e.EpisodeID = l.EpisodeID AND l.ClientEpisodeID =  t.ClientEpisodeID
   INNER JOIN Offender o on e.OffenderID = o.OffenderID
   LEFT OUTER JOIN dbo.tlkpLocation c on c.LocationID = ISNULL(e.ParoleLocationID,0)
   left outer join cte_nextAppt na on e.EpisodeID = na.EpisodeID
   left outer join cte_lastCaseNote cn on e.EpisodeID = cn.EpisodeID
   left outer join cte_lastAttendedAppt la on e.EpisodeID = la.EpisodeID
  WHERE ((@caseWorkerTypeID = 3  AND s.PsychiatristUserId = @StaffID) OR
    (@caseWorkerTypeID = 4  AND  s.PsychologistUserId = @StaffID) OR
    (@caseWorkerTypeID = 5  AND  s.SocialWorkerUserId = @StaffID)) and
        s.DateAction > DateAdd(Year, -10, GetDate())
        GROUP By (CASE WHEN l.CaseClosureDate IS NULL AND l.CaseBankedDate IS NULL THEN 'ACTIVE'
        WHEN l.CaseClosureDate IS NOT NULL AND l.CaseBankedDate IS NULL THEN 'CLOSED'
        WHEN l.CaseClosureDate IS NULL AND l.CaseBankedDate IS NOT NULL THEN 'BANKED'
        ELSE '' END)`;

    const SOMSSQL = `
      Select
          cp.ppoffice as "paroleunit",
          op.organizationName as "paroleunitname",
          cp.pc290RegReq as "pc290"
      from clientprofile cp
        inner join otherAgencyId o on o.offenderId = cp.offenderId
        left join organizationProf op on cp.ppoffice = op.partyID
      where o.otherIdNum = :cdcrNumber
      `;

    try {
      // Call the stored procedure with parameter
      const results = await fastify.mssqlClient.clientMssql.query(SQL);

      const totalresults = await fastify.mssqlClient.clientMssql.query(SQL_Counts);

      //Loop over results and get SOMS info
      for (let i = 0; i < results.length; i++) {
        let connection;
        let somsresults;
        try {
          connection = await fastify.oracle.getConnection();

          somsresults = await connection.execute(SOMSSQL, { cdcrNumber: { val: results[i].CDCRNUm } });

          results[i].soms = somsresults.rows[0];
        } catch (error) {
          fastify.log.error(error);

          // request.log.error(formatLogMessage(request, reply, error), 'api log');
          // return reply.status(StatusCodes.BAD_REQUEST).send({ message: error.message });
        } finally {
          if (connection) await connection.close();
        }
      }
      // results.forEach(async (R) => {
      //   let connection;
      //   let results;
      //   try {
      //     connection = await fastify.oracle.getConnection();

      //     results = await connection.execute(SOMSSQL, { cdcrNumber: { val: R.CDCRNUm } });

      //     R.soms = results.rows[0];
      //   } catch (error) {
      //     fastify.log.error(error);

      //     // request.log.error(formatLogMessage(request, reply, error), 'api log');
      //     // return reply.status(StatusCodes.BAD_REQUEST).send({ message: error.message });
      //   } finally {
      //     if (connection) await connection.close();
      //   }
      // });

      // results is usually an array of rows depending on DB
      return reply.send({ data: results, counts: totalresults });
    } catch (err) {
      fastify.log.error(err);
      return reply.status(500).send({ error: 'Failed to call stored procedure' });
    }
  });
};
