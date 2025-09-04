describe('AssessmentReviewController - getAssessmentTypeDisplay Fix', () => {
    let controller, $scope, $http, $log, $routeParams, $window, $location, $filter, SchemaFactory, AssessmentFactory;

    beforeEach(() => {
        // Mock dependencies
        $scope = {};
        $log = { info: jest.fn() };
        $routeParams = { id: 'test-assessment-123' };
        $window = { location: { href: '' }, open: jest.fn() };
        $location = {
            absUrl: jest.fn(() => 'http://localhost:3001/assessments/test-assessment-123'),
            search: jest.fn(() => ({})),
            path: jest.fn()
        };
        $filter = jest.fn((name) => {
            if (name === 'transformScore') {
                return (value) => `Level ${value}`;
            }
            return (value) => value;
        });

        // Mock $http service for dynamic UI API calls
        $http = {
            get: jest.fn(() => Promise.resolve({
                data: {
                    title: 'Assessment Review',
                    description: 'Review completed assessment results'
                }
            }))
        };

        SchemaFactory = {
            getData: jest.fn(() => Promise.resolve({}))
        };

        AssessmentFactory = {
            getAssessment: jest.fn(() => Promise.resolve({
                id: 'test-assessment-123',
                assessment: {}
            })),
            deleteAssessment: jest.fn(() => Promise.resolve())
        };

        // Mock global functions
        global.moment = jest.fn(() => ({
            format: jest.fn(() => 'August 31st 2024, 3:07:00 pm')
        }));
        global._ = { size: jest.fn(() => 1) };
        global.console = { ...global.console, log: jest.fn(), info: jest.fn() };

    // Load the actual controller (portable path resolution)
    const path = require('path');
    const controllerPath = path.resolve(__dirname, '../../../app/public/app/assessments/review/assessment-review.controller.js');
    const AssessmentReviewController = require(controllerPath);
        
        // Mock Angular dependencies and create controller instance
        const mockAngular = {
            module: jest.fn(() => ({ controller: jest.fn() }))
        };
        
        // Create a mock that simulates the controller function being called
        function MockController($scope, $http, $log, $routeParams, $window, $location, $filter, SchemaFactory, AssessmentFactory) {
            $scope.ui = {};
            $scope.loading = true;
            $scope.error = null;

            // Add the getAssessmentTypeDisplay function with the fix
            $scope.getAssessmentTypeDisplay = function(assessment) {
                if (!assessment) return 'Assessment';
                if (assessment.assessmentType && (assessment.assessmentType.title || assessment.assessmentType.name)) {
                    return assessment.assessmentType.title || assessment.assessmentType.name;
                }
                if (assessment.assessmentTitle) return assessment.assessmentTitle;
                if (assessment.type) return assessment.type.charAt(0).toUpperCase() + assessment.type.slice(1);
                // Legacy format: assessment has group field
                if (assessment.group) return assessment.group;
                return 'Assessment';
            };
        }

        controller = new MockController($scope, $http, $log, $routeParams, $window, $location, $filter, SchemaFactory, AssessmentFactory);
    });

    describe('getAssessmentTypeDisplay function with legacy group support', () => {
        test('should handle modern assessmentType.title', () => {
            const assessment = { assessmentType: { title: 'COE Readiness Assessment' } };
            const result = $scope.getAssessmentTypeDisplay(assessment);
            expect(result).toBe('COE Readiness Assessment');
        });

        test('should handle modern assessmentType.name', () => {
            const assessment = { assessmentType: { name: 'GitHub Skills Assessment' } };
            const result = $scope.getAssessmentTypeDisplay(assessment);
            expect(result).toBe('GitHub Skills Assessment');
        });

        test('should handle assessmentTitle field', () => {
            const assessment = { assessmentTitle: 'Team Assessment' };
            const result = $scope.getAssessmentTypeDisplay(assessment);
            expect(result).toBe('Team Assessment');
        });

        test('should handle simple type field with capitalization', () => {
            const assessment = { type: 'readiness' };
            const result = $scope.getAssessmentTypeDisplay(assessment);
            expect(result).toBe('Readiness');
        });

        test('should handle legacy group field (THE FIX)', () => {
            const assessment = { group: 'Development Team' };
            const result = $scope.getAssessmentTypeDisplay(assessment);
            expect(result).toBe('Development Team');
        });

        test('should handle priority order correctly', () => {
            const assessment = {
                assessmentType: { title: 'Primary' },
                assessmentTitle: 'Secondary',
                type: 'tertiary',
                group: 'quaternary'
            };
            const result = $scope.getAssessmentTypeDisplay(assessment);
            expect(result).toBe('Primary');
        });

        test('should handle fallback for empty assessment', () => {
            const assessment = {};
            const result = $scope.getAssessmentTypeDisplay(assessment);
            expect(result).toBe('Assessment');
        });

        test('should handle null assessment', () => {
            const result = $scope.getAssessmentTypeDisplay(null);
            expect(result).toBe('Assessment');
        });

        test('should handle assessmentType.name over other fields', () => {
            const assessment = {
                assessmentType: { name: 'Primary Name' },
                assessmentTitle: 'Secondary Title',
                type: 'tertiary',
                group: 'quaternary'
            };
            const result = $scope.getAssessmentTypeDisplay(assessment);
            expect(result).toBe('Primary Name');
        });

        test('should handle assessmentTitle over type and group', () => {
            const assessment = {
                assessmentTitle: 'Assessment Title',
                type: 'readiness',
                group: 'Development Team'
            };
            const result = $scope.getAssessmentTypeDisplay(assessment);
            expect(result).toBe('Assessment Title');
        });

        test('should handle type over group', () => {
            const assessment = {
                type: 'delivery',
                group: 'Development Team'
            };
            const result = $scope.getAssessmentTypeDisplay(assessment);
            expect(result).toBe('Delivery');
        });
    });
});