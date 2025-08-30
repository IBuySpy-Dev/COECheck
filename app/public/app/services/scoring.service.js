(function() {
    'use strict';

    angular
        .module('app')
        .factory('ScoringService', ScoringService);

    ScoringService.$inject = ['$http', '$log'];

    function ScoringService($http, $log) {
        
        var service = {
            getScoringConfig: getScoringConfig,
            normalizeScore: normalizeScore,
            getScoreLabel: getScoreLabel,
            calculateNormalizedAverage: calculateNormalizedAverage
        };

        var scoringConfigs = {}; // Cache for scoring configurations

        return service;

        ////////////////

        function getScoringConfig(assessmentTypeId) {
            // Return cached config if available
            if (scoringConfigs[assessmentTypeId]) {
                return Promise.resolve(scoringConfigs[assessmentTypeId]);
            }

            // Fetch scoring config from schema
            return $http.get('/api/schema/' + assessmentTypeId)
                .then(function(response) {
                    var schema = response.data;
                    var scoringConfig = schema.scoring || getDefaultScoringConfig();
                    
                    // Cache the config
                    scoringConfigs[assessmentTypeId] = scoringConfig;
                    
                    return scoringConfig;
                })
                .catch(function(error) {
                    $log.error('Failed to fetch scoring config for assessment type:', assessmentTypeId, error);
                    
                    // Return default scoring config as fallback
                    var defaultConfig = getDefaultScoringConfig();
                    scoringConfigs[assessmentTypeId] = defaultConfig;
                    return defaultConfig;
                });
        }

        function getDefaultScoringConfig() {
            return {
                type: "traditional",
                scale: {
                    min: 1,
                    max: 4,
                    normalizeTo: 4,
                    divideBy: 1
                },
                labels: {
                    "1": "Beginning",
                    "2": "Developing", 
                    "3": "Defined",
                    "4": "Optimized"
                }
            };
        }

        function normalizeScore(score, scoringConfig) {
            if (!scoringConfig || !scoringConfig.scale) {
                return score;
            }

            var scale = scoringConfig.scale;
            
            // For L0-L400 type scoring, divide by 100 to normalize to 0-4 range
            if (scoringConfig.type === 'L0-L400' && scale.divideBy > 1) {
                return +(score / scale.divideBy).toFixed(2);
            }
            
            // For traditional scoring, return as-is
            return score;
        }

        function getScoreLabel(score, scoringConfig) {
            if (!scoringConfig || !scoringConfig.labels) {
                return score.toString();
            }

            // For L0-L400 scoring, use the original score value for label lookup
            var labelKey = score.toString();
            
            if (scoringConfig.labels[labelKey]) {
                return scoringConfig.labels[labelKey];
            }

            // Fallback to score value
            return score.toString();
        }

        function calculateNormalizedAverage(values, scoringConfig) {
            if (!values || values.length === 0) {
                return 0;
            }

            // Calculate sum of all values
            var sum = 0;
            for (var i = 0; i < values.length; i++) {
                sum += parseInt(values[i]);
            }

            // Calculate average
            var average = +(sum / values.length).toFixed(2);

            // Normalize the average based on scoring configuration
            return normalizeScore(average, scoringConfig);
        }
    }

})();
