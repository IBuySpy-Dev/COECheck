(function () {
	'use strict';

	// Manually bootstrap the application
	angular.element(document).ready(function () {
		console.log('Document ready - starting bootstrap process');

		// Query the environment endpoint to retrieve values needed for Angular constants
		console.log('Making API call to api/environment');
		$.getJSON('api/environment', function (data) {
			console.log('Environment data received:', data);

			// Create an Angular constant from the returned configuration data		
			angular
				.module('app')
				.constant('environment', data);

			console.log('About to bootstrap Angular application');
			// Manually initiate the application bootstrap process
			angular
				.bootstrap(document, ['app']);
			console.log('Angular bootstrap complete');

		}).fail(function(error) {
			console.error('Failed to load environment data:', error);
		});

	});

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

		]);

})();