import { beforeEach, describe, expect, test, vi } from 'vitest';
const { default: configureServiceBindings } = await import('../index');

const consoleLogger = {
  debug: (obj, msg) => console.log(`[DEBUG] obj: ${JSON.stringify(obj)}, msg: ${msg}`),
  error: (obj, msg) => console.error(`[ERROR] obj: ${JSON.stringify(obj)}, msg: ${msg}`),
  info: (obj, msg) => console.log(`[INFO] obj: ${JSON.stringify(obj)}, msg: ${msg}`),
}

describe('configureServiceBindings', () => {
  beforeEach(async () => {
    vi.resetModules();
    vi.unstubAllEnvs();
  });

  test('Processes custom service bindings', async () => {
    vi.stubEnv('NODE_CONFIG_DIR', __dirname + '/config/standard');
    vi.stubEnv('SB1_ENV', 'env-1');
    vi.stubEnv('SB2_ENV', 'env-2');
    const serviceBindingRoot = './test/bindings/standard';

    const config = configureServiceBindings({ serviceBindingRoot });

    expect(config).toEqual({
      setting1: {
        value1: 'value1',
      },
      'service-binding-1': {
        'key-from-default': 'key',
        'key-from-env': 'env-1',
        'key-from-sb': 'a',
      },
      nested: {
        'service-binding-2': {
          'key-from-default': 'key',
          'key-from-env': 'env-2',
          'key-from-sb': 'c',
        },
      },
      mixed: {
        'key-from-sb-1': 'b',
        'key-from-sb-2': 'd',
      },
    });
  });

  test('throws when env variable missing', async () => {
    vi.stubEnv('SUPPRESS_NO_CONFIG_WARNING', '1');

    expect(() => configureServiceBindings()).toThrowError('Service Binding Root Not Set');
  });

  test('throws when custom-service-bindings file missing', async () => {   
    vi.stubEnv('NODE_CONFIG_DIR', __dirname + '/config/missing-custom-service-bindings-file');
    const serviceBindingRoot = '/bindings/1';

    expect(() => configureServiceBindings({ serviceBindingRoot })).toThrowError(
      'custom-service-bindings.json not found',
    );
  });

  test('throws when custom-service-bindings is not valid json', () => {
    vi.stubEnv('NODE_CONFIG_DIR', __dirname + '/config/invalid-service-bindings-file');
    const serviceBindingRoot = '/bindings';

    expect(() => configureServiceBindings({ serviceBindingRoot })).toThrowError(
      'Syntax Error in custom-service-bindings.json',
    );
  });

  test('throws when service bindings dir does not exist', () => {
    vi.stubEnv('NODE_CONFIG_DIR', __dirname + '/config/standard');
    const serviceBindingRoot = '/folder/does/not/exist/';

    expect(() => configureServiceBindings({ serviceBindingRoot })).toThrowError(
      'Service Binding Root does not exist',
    );
  });
});