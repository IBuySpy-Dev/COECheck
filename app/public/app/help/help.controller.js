(function () {
    'use strict';

    angular
        .module('app')
        .controller('HelpController', HelpController);

    HelpController.$inject = ['$scope', '$http', '$log', 'DocumentationFactory'];
    function HelpController($scope, $http, $log, DocumentationFactory) {
        console.log('HelpController activated');
        
        $scope.ui = {};
        $scope.loading = true;
        $scope.error = null;

        // Initialize controller
        activate();

        ////////////////

        function activate() {
            console.log('HelpController - Starting activation');
            fetchUiDefinition();
            loadHelpContent();
        }

        function fetchUiDefinition() {
            console.log('HelpController - Fetching UI definition from API');
            $scope.loading = true;
            
            $http.get('/api/ui/help')
                .then(function(response) {
                    console.log('HelpController - UI API response received:', response.data);
                    $scope.ui = response.data;
                    $scope.loading = false;
                    $scope.error = null;
                })
                .catch(function(error) {
                    console.error('HelpController - Failed to fetch UI definition:', error);
                    $scope.error = 'Failed to load content';
                    $scope.loading = false;
                    
                    // Fallback UI data
                    $scope.ui = {
                        title: 'Help',
                        description: 'Get help and guidance for using the COECheck assessment tool',
                        githubLink: {
                            text: 'https://github.com/GSIAzureCOE/COECheck',
                            url: 'https://github.com/GSIAzureCOE/COECheck'
                        },
                        video: {
                            title: 'Tutorial Video',
                            status: 'Coming Soon'
                        },
                        loading: {
                            text: 'Loading help content...'
                        }
                    };
                });
        }

        function loadHelpContent() {
            getData();
        }       

        function getData() {
            $scope.loadingContent = true;
            
            // get help content
            DocumentationFactory.getHelp().then(function (results) {
                // store data in scope
                $scope.helpContent = results;
                // hide loading indicator
                $scope.loadingContent = false;
            });
        }

        // Expose functions to scope if needed
        $scope.refreshContent = fetchUiDefinition;

    }

    // Export for testing
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = HelpController;
    }

})();
