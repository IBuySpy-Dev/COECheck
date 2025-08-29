(function () {
    'use strict';

    angular
        .module('app')
        .filter('transformScore', TransformScoreFilter);

    function TransformScoreFilter() {

        return function (score) {

            // Handle undefined or null scores
            if (score === undefined || score === null || isNaN(score)) {
                return 'No Score';
            }

            // Convert score to number if it's a string
            score = Number(score);

            // Handle Azure SE Skills assessment L0-L400 scale (0, 100, 200, 300, 400)
            if (score >= 0 && score <= 400 && (score % 100 === 0 || score === 0)) {
                if (score === 0) return 'No Experience (L0)';
                if (score === 100) return 'I understand and can explain the high-level concept to a customer (L100)';
                if (score === 200) return 'Intermediate proficiency—can deliver solutions with guidance (L200)';
                if (score === 300) return 'Advanced proficiency—can deliver solutions independently (L300)';
                if (score === 400) return 'Expert—can train others and lead in this area (L400)';
            }

            // Handle normalized Azure SE Skills scores (0-4 range converted from 0-400)
            if (score >= 0 && score <= 4) {
                if (score === 0) return 'No Experience';
                if (score >= 0.1 && score < 1.5) return 'Basic';
                if (score >= 1.5 && score < 2.5) return 'Intermediate';
                if (score >= 2.5 && score < 3.5) return 'Advanced';
                if (score >= 3.5 && score <= 4) return 'Expert';
            }

            // Handle legacy COE scale (1-4 range)
            if (score >= 1 && score < 1.74) {
                return 'Basic';
            }

            if (score >= 1.75 && score < 2.49) {
                return 'Standardized';
            }

            if (score >= 2.5 && score < 3.24) {
                return 'Advanced';
            }

            if (score >= 3.25 && score <= 4) {
                return 'Dynamic';
            }

            // Handle high numeric scores (likely need normalization)
            if (score > 4) {
                // Attempt to normalize high scores to 0-4 range
                let normalizedScore = score / 100; // Convert 0-400 to 0-4
                if (normalizedScore >= 0 && normalizedScore <= 4) {
                    return TransformScoreFilter()(normalizedScore);
                }
            }

            // Fallback for unexpected values
            return `Score: ${score}`;

        };

    }
})();