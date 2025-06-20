import Path from 'path';
import { afterEach, describe, test, vi } from 'vitest';
import { getServiceBindingDir, getConfigDir } from '../util';
import { expect } from 'vitest';

describe('util.js', () => {
  describe('getAbsolutePath', () => {
    test.each(['/', '/tmp'])('returns path when starting with slash: %s', (path) => {
      const absolutePath = getServiceBindingDir(path);
      expect(absolutePath).toBe(path);
    });

    test.each(['./', './test', '../config-service-bindings'])(
      'returns relative path when starting with dot: %s',
      (path) => {
        const expectedPath = Path.join(process.cwd(), path);
        const absolutePath = getServiceBindingDir(path);
        expect(absolutePath).toBe(expectedPath);
      },
    );

    test('throws if directory does not exist', () => {
      const path = '/folder/does/not/exist/';
      expect(() => getServiceBindingDir(path)).toThrowError(`Service Binding Root does not exist`);
    });
  });

  describe('getConfigDir', () => {
    afterEach(() => {
      vi.unstubAllEnvs();
    });

    test('returns path when environment variable set', () => {
      const dir = '/some/dir';
      vi.stubEnv('NODE_CONFIG_DIR', dir);
      expect(getConfigDir()).toBe(dir);
    });

    test('returns default path when environment variable not set', () => {
      const dir = Path.join(process.cwd(), 'config');
      expect(getConfigDir()).toBe(dir);
    });
  });
});
