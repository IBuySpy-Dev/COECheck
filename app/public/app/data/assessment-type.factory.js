(function () {
    'use strict';

    angular
        .module('app')
        .factory('AssessmentTypeFactory', AssessmentTypeFactory);

    AssessmentTypeFactory.$inject = ['$http', '$log'];

    function AssessmentTypeFactory($http, $log) {

        var service = {
            getData: getData,
            getAvailableTypes: getAvailableTypes,
            getDefaultType: getDefaultType,
            getAssessmentType: getAssessmentType,
            createAssessmentType: createAssessmentType,
            updateAssessmentType: updateAssessmentType,
            deleteAssessmentType: deleteAssessmentType,
            setDefaultType: setDefaultType
        };

        return service;

        ////////////////

        function getData() {
            return $http.get('/api/assessment-types')
                .then(function(response) {
                    $log.info('AssessmentTypeFactory.getData() - Success');
                    return response.data;
                })
                .catch(function(error) {
                    $log.error('AssessmentTypeFactory.getData() - Error:', error);
                    throw error;
                });
        }

        function getAvailableTypes() {
            return $http.get('/api/assessment-types/available')
                .then(function(response) {
                    $log.info('AssessmentTypeFactory.getAvailableTypes() - Success');
                    return response.data;
                })
                .catch(function(error) {
                    $log.error('AssessmentTypeFactory.getAvailableTypes() - Error:', error);
                    throw error;
                });
        }

        function getDefaultType() {
            return $http.get('/api/assessment-types/default')
                .then(function(response) {
                    $log.info('AssessmentTypeFactory.getDefaultType() - Success');
                    return response.data;
                })
                .catch(function(error) {
                    $log.error('AssessmentTypeFactory.getDefaultType() - Error:', error);
                    throw error;
                });
        }

        function getAssessmentType(id) {
            return $http.get('/api/assessment-types/' + id)
                .then(function(response) {
                    $log.info('AssessmentTypeFactory.getAssessmentType() - Success');
                    return response.data;
                })
                .catch(function(error) {
                    $log.error('AssessmentTypeFactory.getAssessmentType() - Error:', error);
                    throw error;
                });
        }

        function createAssessmentType(assessmentType) {
            return $http.post('/api/assessment-types', assessmentType)
                .then(function(response) {
                    $log.info('AssessmentTypeFactory.createAssessmentType() - Success');
                    return response.data;
                })
                .catch(function(error) {
                    $log.error('AssessmentTypeFactory.createAssessmentType() - Error:', error);
                    throw error;
                });
        }

        function updateAssessmentType(id, assessmentType) {
            return $http.put('/api/assessment-types/' + id, assessmentType)
                .then(function(response) {
                    $log.info('AssessmentTypeFactory.updateAssessmentType() - Success');
                    return response.data;
                })
                .catch(function(error) {
                    $log.error('AssessmentTypeFactory.updateAssessmentType() - Error:', error);
                    throw error;
                });
        }

        function deleteAssessmentType(id) {
            return $http.delete('/api/assessment-types/' + id)
                .then(function(response) {
                    $log.info('AssessmentTypeFactory.deleteAssessmentType() - Success');
                    return response.data;
                })
                .catch(function(error) {
                    $log.error('AssessmentTypeFactory.deleteAssessmentType() - Error:', error);
                    throw error;
                });
        }

        function setDefaultType(id) {
            return $http.put('/api/assessment-types/' + id + '/set-default')
                .then(function(response) {
                    $log.info('AssessmentTypeFactory.setDefaultType() - Success');
                    return response.data;
                })
                .catch(function(error) {
                    $log.error('AssessmentTypeFactory.setDefaultType() - Error:', error);
                    throw error;
                });
        }
    }

})();
