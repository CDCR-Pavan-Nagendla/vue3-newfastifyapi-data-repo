const FileSystem = require('fs');
const Path = require('path');

function getServiceBindingDir(serviceBindingRoot) {
  const currentDir = process.cwd();

  let root = serviceBindingRoot;
  if (root.indexOf('.') === 0) {
    root = Path.join(currentDir, serviceBindingRoot);
  }

  if (!FileSystem.existsSync(root)) {
    const msg = `Service Binding Root does not exist: ${root}`;
    console.error(msg);
    throw new Error(msg);
  }

  return root;
}

function getConfigDir() {
  return process.env.NODE_CONFIG_DIR ?? Path.join(process.cwd(), 'config');
}

function initLogger(logger) {
  return logger ?? require('abstract-logging');
}

module.exports = {
  getConfigDir,
  getServiceBindingDir,
  initLogger,
};
