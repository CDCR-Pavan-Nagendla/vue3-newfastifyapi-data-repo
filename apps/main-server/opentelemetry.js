// 'use strict';

// // Force the OTEL LOGGER off if not provided before we load the modules
// // This has to come before importing any of the OTEL libraries
// if (!process.env.OTEL_EXPORTER_LOGS_ENDPOINT) {
//   if (!process.env.OTEL_LOGS_EXPORTER || process.env.OTEL_LOGS_EXPORTER === 'oltp') {
//     process.env.OTEL_LOGS_EXPORTER = 'none'; // 'console', 'oltp'
//   }
// }

// const { diag, DiagConsoleLogger, DiagLogLevel } = require('@opentelemetry/api');
// // https://open-telemetry.github.io/opentelemetry-js/enums/_opentelemetry_api.DiagLogLevel.html
// //diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.ERROR);
// diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.WARN);
// //diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.INFO);
// //diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.DEBUG);
// //diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.ALL);

// const { NodeSDK } = require('@opentelemetry/sdk-node');
// const { BatchSpanProcessor } = require('@opentelemetry/sdk-trace-node');
// const { envDetector, processDetector } = require('@opentelemetry/resources');
// const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-http');
// const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
// const { Resource } = require('@opentelemetry/resources');
// const { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION } = require('@opentelemetry/semantic-conventions');
// const { PeriodicExportingMetricReader } = require('@opentelemetry/sdk-metrics');
// const { BatchLogRecordProcessor } = require('@opentelemetry/sdk-logs');
// const { OTLPMetricExporter } = require('@opentelemetry/exporter-metrics-otlp-http');
// const { OTLPLogExporter } = require('@opentelemetry/exporter-logs-otlp-http');
// const { FastifyInstrumentation } = require('@opentelemetry/instrumentation-fastify');

// const packagejson = require('./package.json');

// const resource = {
//   [ATTR_SERVICE_NAME]: (packagejson.name || 'missing') + '_server',
//   [ATTR_SERVICE_VERSION]: packagejson.version || 'missing',
// };

// const nodeSDKConfig = {
//   resourceDetectors: [envDetector, processDetector],
//   resource: new Resource(resource),
//   instrumentations: [getNodeAutoInstrumentations(), new FastifyInstrumentation()],
// };

// if (process.env.OTEL_EXPORTER_OTLP_ENDPOINT) {
//   console.log('Setting up tracing endpoint - OTEL_EXPORTER_OTLP_ENDPOINT: ', process.env.OTEL_EXPORTER_OTLP_ENDPOINT);
//   const otlpTraceExporter = new OTLPTraceExporter({
//     url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT,
//   });
//   nodeSDKConfig.spanProcessors = [
//     new BatchSpanProcessor(otlpTraceExporter, {
//       // The maximum queue size. After the size is reached spans are dropped.
//       maxQueueSize: 2048,
//       // The maximum batch size of every export. It must be smaller or equal to maxQueueSize.
//       maxExportBatchSize: 512,
//       // The interval between two consecutive exports
//       scheduledDelayMillis: 5000,
//       // How long the export can run before it is cancelled
//       exportTimeoutMillis: 30000,
//     }),
//   ];
// }

// if (process.env.OTEL_EXPORTER_METRICS_ENDPOINT) {
//   console.log(
//     'Setting up metrics endpoint - OTEL_EXPORTER_METRICS_ENDPOINT: ',
//     process.env.OTEL_EXPORTER_METRICS_ENDPOINT
//   );
//   nodeSDKConfig.metricReader = new PeriodicExportingMetricReader({
//     exporter: new OTLPMetricExporter({
//       url: process.env.OTEL_EXPORTER_METRICS_ENDPOINT,
//     }),
//     exportIntervalMillis: 1000,
//   });
// }

// if (process.env.OTEL_EXPORTER_LOGS_ENDPOINT) {
//   console.log('Setting up logging endpoint - OTEL_EXPORTER_LOGS_ENDPOINT: ', process.env.OTEL_EXPORTER_LOGS_ENDPOINT);
//   nodeSDKConfig.logRecordProcessors = new BatchLogRecordProcessor(
//     new OTLPLogExporter({
//       url: process.env.OTEL_EXPORTER_LOGS_ENDPOINT,
//     })
//   );
// }

// console.info({ msg: 'starting opentelemetry tracing sdk' });
// const sdk = new NodeSDK(nodeSDKConfig);
// sdk.start();

// process.on('SIGINT', () => {
//   sdk
//     .shutdown()
//     .then(() => console.info({ msg: 'opentelemetry tracing terminated' }))
//     .catch((error) => console.error(error, { msg: 'error terminating tracing' }));
// });
