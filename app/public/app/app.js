(function () {
	'use strict';

	angular
		.module('app', [

			// Angular Modules
			'ngAnimate',
			'ngRoute',
			'ngSanitize',

			// Vendor Modules
			'ui.bootstrap'
			//'ApplicationInsightsModule'
			//'ng-fx'

			// Custom Modules

		])
		.run(run);

	run.$inject = ['$rootScope', '$http', '$location'];

	function run($rootScope, $http, $location) {
		console.log('🔧 Angular app run block executing');
		
		$rootScope.environment = {};

		// Load environment variables
		$http.get('/api/environment')
			.then(function(response) {
				console.log('🔧 Environment loaded:', response.data);
				$rootScope.environment = response.data;
			})
			.catch(function(error) {
				console.error('🔧 Failed to load environment:', error);
				$rootScope.environment = { NODE_ENV: 'development' };
			});
	}

})();