const FileSystem = require('fs');
const Path = require('path');
const Util = require('./util');

var log;

function _loadCustomServiceBindings() {
  const file = 'custom-service-bindings.json';
  const configDir = Util.getConfigDir();

  const path = Path.join(configDir, file);
  if (!FileSystem.existsSync(path)) throw new Error(`${file} not found: ${path}`);

  try {
    const content = FileSystem.readFileSync(path, 'utf8');
    const parsed = JSON.parse(content);

    log.debug({ 'custom-service-bindings': parsed }, `Parsed ${file}`);

    return parsed;
  } catch (error) {
    if (error instanceof SyntaxError) {
      const msg = `Syntax Error in ${file}`;
      log.error(error, msg);
      throw new Error(msg);
    }
    throw error;
  }
}

function _loadServiceBindings(serviceBindingRoot) {
  const absolutePath = Util.getServiceBindingDir(serviceBindingRoot);
  log.debug({ serviceBindingRoot: absolutePath }, 'Found Service Bindings Directory');

  const values = {};
  const redacted = {};

  FileSystem.readdirSync(absolutePath)
    .filter((dir) => FileSystem.statSync(Path.join(absolutePath, dir)).isDirectory())
    .forEach((binding) => {
      const bindingDir = Path.join(absolutePath, binding);
      const keys = FileSystem.readdirSync(bindingDir).filter(
        (file) => !FileSystem.statSync(Path.join(bindingDir, file)).isDirectory()
      );

      keys.forEach((key) => {
        const id = `${binding.toUpperCase()}_${key.toUpperCase()}`;
        values[id] = FileSystem.readFileSync(Path.join(bindingDir, key), 'utf8');
        redacted[id] = '***';
      });
    });

  log.debug({ 'service-binding-values': redacted }, 'Processed Service Bindings');

  return values;
}

function configureServiceBindings({ serviceBindingRoot, logger } = {}) {
  const config = require('config');
  log = Util.initLogger(logger);

  if (!serviceBindingRoot) serviceBindingRoot = process.env.SERVICE_BINDING_ROOT;
  if (!serviceBindingRoot) throw new Error('Service Binding Root Not Set');

  const customServiceBindings = _loadCustomServiceBindings();
  const serviceBindings = _loadServiceBindings(serviceBindingRoot);

  const substitutedValues = config.util.substituteDeep(customServiceBindings, serviceBindings);
  const updatedConfig = config.util.extendDeep(config, substitutedValues);

  return updatedConfig;
}

module.exports = configureServiceBindings;
