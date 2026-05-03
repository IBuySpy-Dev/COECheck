/**
 * Assessment Configuration
 * Centralizes assessment type configuration and path resolution
 */

const path = require('path');
const fs = require('fs');

/**
 * Get all available assessment types by scanning the assessment-types directory
 * @returns {Array<Object>} Array of assessment type configurations
 */
function getAvailableAssessmentTypes() {
  const assessmentTypesDir = path.join(__dirname, 'assessment-types');
  const assessmentTypes = [];
  
  try {
    // Get all directories in the assessment-types folder
    const directories = fs.readdirSync(assessmentTypesDir, { withFileTypes: true })
      .filter(dirent => dirent.isDirectory())
      .map(dirent => dirent.name);

    // For each directory, check if it has a UI folder
    directories.forEach(dirName => {
      const uiDir = path.join(assessmentTypesDir, dirName, 'ui');
      if (fs.existsSync(uiDir)) {
        assessmentTypes.push({
          key: dirName,
          name: formatAssessmentName(dirName),
          uiPath: uiDir,
          dataPath: path.join(assessmentTypesDir, dirName, 'data'),
          schemaPath: path.join(assessmentTypesDir, dirName, 'schemas')
        });
      }
    });

    console.log(`Found ${assessmentTypes.length} assessment types:`, 
      assessmentTypes.map(t => t.key).join(', '));
    
    return assessmentTypes;
  } catch (error) {
    console.error('Error scanning assessment types:', error);
    return [];
  }
}


//TODO: Make this dynmaic based on available assessment types instead of hardcoding paths in the UI definition files
// This will allow new assessment types to be added without needing to update the UI definition file paths
/**
 * Format assessment directory name into a readable title
 * @param {string} dirName - Directory name (e.g., 'appseskills')
 * @returns {string} Formatted name (e.g., 'Apps SE Skills')
 */
function formatAssessmentName(dirName) {
  // Handle common patterns
  const patterns = {
    'appseskills': 'Apps SE Skills',
    'azureseskills': 'Azure SE Skills', 
    'dataseskills': 'Data SE Skills',
    'infraeskills': 'Infra SE Skills',
    'semanagerskills': 'SE Manager Skills',
    'ghskills': 'GitHub Skills',
    'coecheck': 'COE Check'
  };

  return patterns[dirName] || dirName
    .replace(/([a-z])([A-Z])/g, '$1 $2') // Add space before capitals
    .replace(/^\w/, c => c.toUpperCase()); // Capitalize first letter
}

/**
 * Get dynamic UI file paths for a given page key
 * Automatically includes all available assessment types
 * @param {string} pageKey - The page identifier
 * @returns {Array<string>} Array of possible file paths
 */
function getDynamicUIPaths(pageKey) {
  const availableTypes = getAvailableAssessmentTypes();
  const basePaths = [];

  // Add paths for each available assessment type
  availableTypes.forEach(type => {
    basePaths.push(type.uiPath);
  });

  // Add common/shared UI files
  basePaths.push(
    path.join(__dirname, 'assessment-common/ui'),
    path.join(__dirname, 'dev-fallback/fallback-ui'), // Development fallback UI definitions
    path.join(__dirname, '../public/app', pageKey) // Legacy support
  );

  // Convert base paths to full file paths
  return basePaths.map(basePath => {
    if (basePath.includes(`/${pageKey}`) || basePath.includes('public/app')) {
      // Legacy pattern: /public/app/pageKey/pageKey-ui.json
      return path.join(basePath, `${pageKey}-ui.json`);
    } else {
      // New pattern: /config/assessment-types/type/ui/pageKey-ui.json
      return path.join(basePath, `${pageKey}-ui.json`);
    }
  });
}

/**
 * Get fallback UI definition for pages without specific UI files
 * @param {string} pageKey - The page identifier
 * @returns {Object} Basic UI definition
 */
function getFallbackUIDefinition(pageKey) {
  const availableTypes = getAvailableAssessmentTypes();
  
  if (availableTypes.length === 0) {
    return {
      pageKey: pageKey,
      title: `${pageKey.charAt(0).toUpperCase() + pageKey.slice(1)} Page`,
      description: 'No assessment types are currently configured.',
      message: 'Please configure assessment types to continue.',
      loading: false,
      error: 'NO_ASSESSMENTS_CONFIGURED'
    };
  }

  return {
    pageKey: pageKey,
    title: `${pageKey.charAt(0).toUpperCase() + pageKey.slice(1)} Page`,
    description: `Available assessment types: ${availableTypes.map(t => t.name).join(', ')}`,
    loading: false,
    assessmentTypes: availableTypes.map(type => ({
      key: type.key,
      name: type.name,
      available: true
    }))
  };
}

module.exports = {
  getAvailableAssessmentTypes,
  getDynamicUIPaths,
  getFallbackUIDefinition,
  formatAssessmentName
};
