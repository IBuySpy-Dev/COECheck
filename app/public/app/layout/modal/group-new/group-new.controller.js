(function () {
    'use strict';

    angular
        .module('app')
        .controller('GroupNewModalController', GroupNewModalController);

    GroupNewModalController.$inject = ['$scope', '$log', 'GroupFactory'];

    function GroupNewModalController($scope, $log, GroupFactory) {
        console.log('[Modal] Controller initializing. Scope:', $scope);
        console.log('[Modal] Scope parent:', $scope.$parent);
        
        // Ensure $uibModalInstance is available on $scope if passed as a local (for Bootstrap 5 custom modal service)
        if (typeof $scope.$uibModalInstance === 'undefined' && typeof window !== 'undefined') {
            // Try to find modal instance from parent scope or fallback
            var parent = $scope.$parent;
            while (parent) {
                if (parent.$uibModalInstance) {
                    $scope.$uibModalInstance = parent.$uibModalInstance;
                    console.log('[Modal] Found $uibModalInstance on parent scope');
                    break;
                }
                parent = parent.$parent;
            }
        }
        
        console.log('[Modal] Final $uibModalInstance:', $scope.$uibModalInstance);
        activate();

        function activate() {
            $log.info('GroupNewModalController Activated');
        }

        // Define controller functions
        function submitGroup() {
            console.log('[Modal] Submit button clicked - starting submitGroup');
            console.log('[Modal] Current scope:', $scope);
            console.log('[Modal] Modal instance:', $scope.$uibModalInstance);
            
            var name = $scope.newGroupName;
            console.log('[Modal] Group name entered:', name);
            
            // Clear previous alert message
            $scope.alertMessage = '';
            console.log('[Modal] Cleared alertMessage');
            
            if (!name) {
                $log.error('[Modal] No group name entered');
                $scope.alertMessage = 'Please enter a group name.';
                console.log('[Modal] Set alertMessage to:', $scope.alertMessage);
                $scope.$apply(); // Force digest cycle
                return;
            }
            if (!$scope.$uibModalInstance || typeof $scope.$uibModalInstance.dismiss !== 'function' || typeof $scope.$uibModalInstance.close !== 'function') {
                $log.error('[Modal] $uibModalInstance is missing or invalid on $scope', $scope.$uibModalInstance);
                $scope.alertMessage = 'Modal instance error.';
                console.log('[Modal] Set alertMessage to modal instance error:', $scope.alertMessage);
                $scope.$apply(); // Force digest cycle
                return;
            }
            GroupFactory.addGroup(name).then(function (result) {
                console.log('[Modal] GroupFactory.addGroup resolved:', result);
                if (!result || typeof result !== 'object' || !result.title) {
                    $log.error('[Modal] addGroup returned invalid result:', result);
                    $scope.alertMessage = 'Failed to create group. (Is the backend running?)';
                    $scope.$uibModalInstance.dismiss('error');
                    return;
                }
                $scope.$uibModalInstance.close(result);
            }).catch(function (err) {
                $log.error('[Modal] addGroup error:', err);
                $scope.alertMessage = 'Error creating group: ' + (err && err.message ? err.message : err);
                if ($scope.$uibModalInstance && typeof $scope.$uibModalInstance.dismiss === 'function') {
                    $scope.$uibModalInstance.dismiss('error');
                }
            });
        }

        function cancel() {
            $log.info('[Modal] Cancel button clicked. $uibModalInstance:', $scope.$uibModalInstance);
            try {
                if ($scope.$uibModalInstance) {
                    if (typeof $scope.$uibModalInstance.dismiss === 'function') {
                        $scope.$uibModalInstance.dismiss('cancel');
                    } else if (typeof $scope.$uibModalInstance.close === 'function') {
                        $scope.$uibModalInstance.close();
                    } else {
                        $log.error('[Modal] $uibModalInstance has no dismiss/close method on cancel', $scope.$uibModalInstance);
                    }
                } else {
                    $log.warn('[Modal] $uibModalInstance is undefined on cancel');
                }
            } catch (e) {
                $log.error('[Modal] Exception in cancel:', e);
            }
            // Always forcibly remove modal from DOM after a short delay (in case Bootstrap modal events fail)
            setTimeout(function() {
                var modalEl = document.querySelector('.modal.show');
                if (modalEl && modalEl.parentNode) {
                    modalEl.parentNode.removeChild(modalEl);
                    $log.warn('[Modal] Modal element forcibly removed from DOM after cancel.');
                }
                // Remove any lingering backdrops
                var backdrops = document.querySelectorAll('.modal-backdrop');
                backdrops.forEach(function(bd) {
                    if (bd.parentNode) bd.parentNode.removeChild(bd);
                });
            }, 350);
        }

        // Assign functions to scope
        $scope.submitGroup = submitGroup;
        $scope.cancel = cancel;
        
        // Also assign to parent scope so ng-include scope can access them
        if ($scope.$parent) {
            $scope.$parent.submitGroup = submitGroup;
            $scope.$parent.cancel = cancel;
            $scope.$parent.alertMessage = $scope.alertMessage;
            
            // Make sure alertMessage updates are synced
            $scope.$watch('alertMessage', function(newVal) {
                if ($scope.$parent) {
                    $scope.$parent.alertMessage = newVal;
                }
            });
            
            if ($scope.$parent.$parent) {
                $scope.$parent.$parent.submitGroup = submitGroup;
                $scope.$parent.$parent.cancel = cancel;
            }
        }

    }

})();
