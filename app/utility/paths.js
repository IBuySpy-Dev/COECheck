/**
 * Path utility module for COECheck application
 * Provides consistent path resolution from project root to avoid relative path navigation
 */

const path = require('path');

// Find the project root by looking for package.json
function findProjectRoot(startDir = __dirname) {
    let currentDir = startDir;
    while (currentDir !== path.dirname(currentDir)) {
        if (require('fs').existsSync(path.join(currentDir, 'package.json'))) {
            return currentDir;
        }
        currentDir = path.dirname(currentDir);
    }
    // Fallback - assume we're in app directory
    return path.resolve(__dirname, '..');
}

// Establish the project root (app directory with package.json)
const PROJECT_ROOT = findProjectRoot();
const REPOSITORY_ROOT = path.dirname(PROJECT_ROOT);

/**
 * Resolve path from the app directory root
 * @param {...string} pathSegments - Path segments to join
 * @returns {string} Absolute path from app root
 */
function fromAppRoot(...pathSegments) {
    return path.join(PROJECT_ROOT, ...pathSegments);
}

/**
 * Resolve path from the repository root
 * @param {...string} pathSegments - Path segments to join
 * @returns {string} Absolute path from repository root
 */
function fromRepositoryRoot(...pathSegments) {
    return path.join(REPOSITORY_ROOT, ...pathSegments);
}

/**
 * Get path to config directory
 * @param {...string} pathSegments - Additional path segments
 * @returns {string} Absolute path to config directory
 */
function config(...pathSegments) {
    return fromAppRoot('config', ...pathSegments);
}

/**
 * Get path to routes directory
 * @param {...string} pathSegments - Additional path segments
 * @returns {string} Absolute path to routes directory
 */
function routes(...pathSegments) {
    return fromAppRoot('routes', ...pathSegments);
}

/**
 * Get path to public directory
 * @param {...string} pathSegments - Additional path segments
 * @returns {string} Absolute path to public directory
 */
function publicDir(...pathSegments) {
    return fromAppRoot('public', ...pathSegments);
}

/**
 * Get path to tests directory
 * @param {...string} pathSegments - Additional path segments
 * @returns {string} Absolute path to tests directory
 */
function tests(...pathSegments) {
    return fromRepositoryRoot('tests', ...pathSegments);
}

/**
 * Get path to temp artifacts directory
 * @param {...string} pathSegments - Additional path segments
 * @returns {string} Absolute path to temp artifacts directory
 */
function tempArtifacts(...pathSegments) {
    return fromRepositoryRoot('.temp', 'artifacts', ...pathSegments);
}

module.exports = {
    PROJECT_ROOT,
    REPOSITORY_ROOT,
    fromAppRoot,
    fromRepositoryRoot,
    config,
    routes,
    publicDir,
    tests,
    tempArtifacts
};