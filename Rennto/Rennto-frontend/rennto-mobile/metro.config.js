const fs = require('fs');
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const projectRoot = __dirname;
const config = getDefaultConfig(projectRoot);

// Ensure Metro watches this mobile package and only existing directories
const watchFolders = config.watchFolders ? [...config.watchFolders] : [];
if (!watchFolders.includes(projectRoot)) {
  watchFolders.push(projectRoot);
}
config.watchFolders = watchFolders.filter((folderPath) => fs.existsSync(folderPath));

// Ensure node_modules path is included and existing
if (config.resolver) {
  const nodeModulesPaths = config.resolver.nodeModulesPaths ? [...config.resolver.nodeModulesPaths] : [];
  const localModules = path.resolve(projectRoot, 'node_modules');
  if (!nodeModulesPaths.includes(localModules)) {
    nodeModulesPaths.push(localModules);
  }
  config.resolver.nodeModulesPaths = nodeModulesPaths.filter((folderPath) => fs.existsSync(folderPath));
}

module.exports = withNativeWind(config, { input: './global.css' });
