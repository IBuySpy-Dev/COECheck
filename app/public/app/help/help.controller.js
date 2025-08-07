(function () {
    'use strict';

    angular
        .module('app')
        .controller('HelpController', HelpController);

    HelpController.$inject = ['$scope', '$log', 'DocumentationFactory'];
    function HelpController($scope, $log, DocumentationFactory) {
        var vm = this;

        activate();

        ////////////////

        function activate() {
            $scope.loading = true;
            
            $log.info('HelpController activated');

            getData();

        }       

        function getData() {
            // loading indicator already set in activate()

            // get all Groups
            DocumentationFactory.getHelp().then(function (results) {

                // store data in scope
                $scope.helpContent = results;

                // hide loading indicator
                $scope.loading = false;

            });

        }

    }

    // Export for testing
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = HelpController;
    }

})();
