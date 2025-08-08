(function() {
    'use strict';

    angular
        .module('app')
        .factory('BootstrapModal', BootstrapModal);

    BootstrapModal.$inject = ['$compile', '$rootScope', '$q', '$timeout', '$controller'];

    function BootstrapModal($compile, $rootScope, $q, $timeout, $controller) {
        
        var service = {
            open: open
        };

        return service;

        ////////////////

        function open(options) {
            var deferred = $q.defer();
            var modalScope = $rootScope.$new();
            var modalId = 'modal-' + Date.now();
            var modalBootstrap;

            function closeModal(result) {
                if (modalBootstrap) {
                    modalBootstrap.hide();
                }
                deferred.resolve(result);
            }

            function dismissModal(reason) {
                if (modalBootstrap) {
                    modalBootstrap.hide();
                }
                deferred.reject(reason);
            }
            
            // Create modal instance object
            var modalInstance = {
                close: function(result) {
                    closeModal(result);
                },
                dismiss: function(reason) {
                    dismissModal(reason);
                }
            };
            
            // Add modal instance methods directly to the modal scope
            modalScope.$uibModalInstance = modalInstance;
            
            // Add resolve data to scope
            if (options.resolve) {
                Object.keys(options.resolve).forEach(function(key) {
                    modalScope[key] = typeof options.resolve[key] === 'function' 
                        ? options.resolve[key]() 
                        : options.resolve[key];
                });
            }
            
            // Initialize controller if specified
            if (options.controller) {
                var controllerDependencies = {
                    $scope: modalScope,
                    $uibModalInstance: modalInstance
                };
                
                // Add resolve data as dependencies
                if (options.resolve) {
                    Object.keys(options.resolve).forEach(function(key) {
                        controllerDependencies[key] = typeof options.resolve[key] === 'function' 
                            ? options.resolve[key]() 
                            : options.resolve[key];
                    });
                }
                
                $controller(options.controller, controllerDependencies);
            }
            
            // Create modal HTML structure with ng-include
            var modalHtml = `
                <div class="modal fade" id="${modalId}" tabindex="-1" aria-hidden="true">
                    <div class="modal-dialog ${options.size === 'sm' ? 'modal-sm' : options.size === 'lg' ? 'modal-lg' : ''}">
                        <div class="modal-content">
                            <div ng-include="'${options.templateUrl}'"></div>
                        </div>
                    </div>
                </div>
            `;

            // Compile and append to body
            var modalElement = $compile(modalHtml)(modalScope);
            angular.element(document.body).append(modalElement);

            // Show modal using Bootstrap 5 API
            $timeout(function() {
                modalBootstrap = new bootstrap.Modal(modalElement[0], {
                    backdrop: 'static',
                    keyboard: true
                });
                modalBootstrap.show();

                // Set focus to first input after modal is shown
                modalElement[0].addEventListener('shown.bs.modal', function() {
                    var firstInput = modalElement[0].querySelector('input, select, textarea');
                    if (firstInput) {
                        $timeout(function() {
                            firstInput.focus();
                        }, 100);
                    }
                });

                // Handle modal close events
                modalElement[0].addEventListener('hidden.bs.modal', function() {
                    modalScope.$destroy();
                    modalElement.remove();
                });
            });
            
            return {
                result: deferred.promise
            };
        }
    }

})();
