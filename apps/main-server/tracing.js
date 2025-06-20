// 'use strict';
// const { context, trace, SpanStatusCode } = require('@opentelemetry/api');
// const packagejson = require('./package.json');

// /**
//  * Global tracer for this app
//  */
// const tracer = trace.getTracer(packagejson.name, packagejson.version);

// /**
//  * Gets the active span
//  * @returns the active span, or null if there isn't one or it isn't recording
//  */
// const getActiveSpan = function () {
//   const span = trace.getActiveSpan(context.active());
//   if (span && span.isRecording()) {
//     return span;
//   }
//   return null;
// };
// /**
//  * Starts a new span.  Remember to end the span once you start one
//  * @param {string} spanName Name of span
//  * @returns new span context
//  */
// const startNewSpan = function (spanName) {
//   const newSpan = tracer.startSpan(spanName);
//   return newSpan;
// };

// /**
//  * Ends a span in progress.  Meant to be used with @startNewSpan
//  * @param {span} currentSpan Active span to end
//  */
// const endSpan = function (currentSpan) {
//   if (currentSpan) {
//     currentSpan.end();
//   }
// };

// /**
//  * Adds an attribute to the current open telemetry span (if one is recording)
//  * @param {string} name Name of attribute
//  * @param {AttributeValue} value value of the attribute
//  */
// const setAttributeOnActiveSpan = function (name, value) {
//   const span = trace.getActiveSpan(context.active());
//   if (span && span.isRecording()) {
//     span.setAttribute(name, value);
//   }
// };

// /**
//  * Makes a new span (and handles and reports errors) around a function
//  * @param {string} name Name of new span
//  * @param {Function} fn Function to wrap in a span
//  * @throws error that is thrown by the function.  It is first added to the span and re-thrown
//  */
// const wrapInNewSpan = async function (name, fn) {
//   if (tracer) {
//     const spanData = await tracer.startActiveSpan(name, async (span) => {
//       try {
//         const data = await fn();
//         if (span && span.isRecording()) {
//           span.setStatus({ code: SpanStatusCode.OK });
//         }
//         return data;
//       } catch (err) {
//         // Records the error.
//         if (span && span.isRecording()) {
//           span.recordException(err);
//         }
//         // Rethrow the exception.
//         throw err;
//       } finally {
//         if (span) {
//           span.end();
//         }
//       }
//     });
//     return spanData;
//   }
// };

// /**
//  * Records an event to the current span.
//  * @param {string} name the name of the event to add to the span.  This can be a quick note that something happened.
//  * @param {Attributes | TimeInput} attributesOrStartTime Optional the attributes that will be added; these are
//  *     associated with this event. Can be also a start time
//  *     if type is {@type TimeInput} and 3rd param is undefined
//  * @param {TimeInput} startTime Optional start time of the event. You can usually leave this blank
//  */
// const recordAnEventToActiveSpan = function (eventName, attributesOrStartTime, startTime) {
//   const span = trace.getActiveSpan(context.active());
//   if (span && span.isRecording()) {
//     span.addEvent(eventName, attributesOrStartTime, startTime);
//   }
// };

// module.exports = {
//   tracer,
//   getActiveSpan,
//   startNewSpan,
//   endSpan,
//   setAttributeOnActiveSpan,
//   wrapInNewSpan,
//   recordAnEventToActiveSpan,
// };
