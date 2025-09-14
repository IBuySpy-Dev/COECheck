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
            
            Promise.all([
                fetch("/api/ui/messages-common").then(response => response.json()),
                fetch("/api/ui/branding-common").then(response => response.json()),
                fetch("/api/ui/table-common").then(response => response.json()),
                fetch("/api/ui/page-header-common").then(response => response.json()),
                fetch("/api/ui/help").then(response => response.json())
            ])
            .then(function(responses) {
                $scope.ui = {
                    messages: responses[0],
                    branding: responses[1], 
                    table: responses[2],
                    pageHeader: responses[3],
                    help: responses[4]
                };
                $scope.loading = false;
                $scope.error = null;
                $scope.$apply();
            })
            .catch(function(error) {
                console.error('HelpController - Failed to fetch UI definition:', error);
                $scope.error = 'Failed to load content';
                $scope.loading = false;
                
                // Comprehensive fallback data
                $scope.ui = {
                    messages: {
                        alerts: {
                            errors: { load_failed: "Failed to load data. Please refresh the page." }
                        }
                    },
                    branding: { title: "COECheck" },
                    table: { headers: { actions: "Actions" } },
                    pageHeader: { title: "Help" },
                    help: {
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
                    }
                };
                $scope.$apply();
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
