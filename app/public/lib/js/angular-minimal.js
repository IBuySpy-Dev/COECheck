/* 
 * Minimal Angular.js stub for offline environments
 * This provides the basic Angular structure needed for the COECheck app
 * to load when external CDN dependencies are blocked.
 */

// Create a minimal Angular object that provides the basic structure
window.angular = {
    version: { full: '1.8.3-offline-stub' },
    
    module: function(name, dependencies) {
        var module = {
            controller: function(name, controller) {
                console.log('Registering controller:', name);
                return module;
            },
            factory: function(name, factory) {
                console.log('Registering factory:', name);
                return module;
            },
            service: function(name, service) {
                console.log('Registering service:', name);
                return module;
            },
            filter: function(name, filter) {
                console.log('Registering filter:', name);
                return module;
            },
            config: function(configFn) {
                console.log('Registering config');
                return module;
            },
            run: function(runFn) {
                console.log('Registering run block');
                return module;
            }
        };
        
        console.log('Creating Angular module:', name);
        return module;
    },
    
    bootstrap: function(element, modules) {
        console.log('Bootstrap called for modules:', modules);
        // In offline mode, we'll manually trigger a simple page load
        document.addEventListener('DOMContentLoaded', function() {
            showOfflineMessage();
        });
    },
    
    element: function(elem) {
        return {
            ready: function(fn) { 
                if (document.readyState === 'loading') {
                    document.addEventListener('DOMContentLoaded', fn);
                } else {
                    fn();
                }
            }
        };
    }
};

// Minimal jQuery stub for basic functionality
if (!window.$) {
    window.$ = function(selector) {
        if (typeof selector === 'function') {
            // Document ready
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', selector);
            } else {
                selector();
            }
            return;
        }
        
        var elements = document.querySelectorAll(selector);
        return {
            length: elements.length,
            get: function(index) { return elements[index]; },
            each: function(fn) {
                for (var i = 0; i < elements.length; i++) {
                    fn.call(elements[i], i, elements[i]);
                }
                return this;
            },
            on: function(event, handler) {
                for (var i = 0; i < elements.length; i++) {
                    elements[i].addEventListener(event, handler);
                }
                return this;
            }
        };
    };
    
    // Add some jQuery global methods
    $.getJSON = function(url) {
        return fetch(url).then(response => response.json());
    };
}

// Add lodash minimal stub
if (!window._) {
    window._ = {
        VERSION: '4.17.21-stub',
        isUndefined: function(value) { return value === undefined; },
        isNull: function(value) { return value === null; },
        isEmpty: function(value) { 
            return value == null || (Array.isArray(value) && value.length === 0) || 
                   (typeof value === 'object' && Object.keys(value).length === 0);
        },
        forEach: function(collection, iteratee) {
            if (Array.isArray(collection)) {
                collection.forEach(iteratee);
            } else if (typeof collection === 'object') {
                Object.keys(collection).forEach(key => iteratee(collection[key], key));
            }
        },
        map: function(collection, iteratee) {
            return Array.isArray(collection) ? collection.map(iteratee) : [];
        },
        filter: function(collection, predicate) {
            return Array.isArray(collection) ? collection.filter(predicate) : [];
        },
        find: function(collection, predicate) {
            return Array.isArray(collection) ? collection.find(predicate) : undefined;
        }
    };
}

// Add moment.js stub (dayjs compatibility will handle this)
if (!window.moment) {
    window.moment = function(date) {
        return {
            format: function(format) {
                return new Date(date).toLocaleDateString();
            },
            valueOf: function() {
                return new Date(date).getTime();
            }
        };
    };
    window.moment.version = '2.29.4-stub';
}

function showOfflineMessage() {
    // Show a message that the app is in offline mode
    var body = document.body;
    if (body && !document.getElementById('offline-notice')) {
        var notice = document.createElement('div');
        notice.id = 'offline-notice';
        notice.style.cssText = `
            position: fixed; 
            top: 0; 
            left: 0; 
            right: 0; 
            background: #ff6b35; 
            color: white; 
            padding: 10px; 
            text-align: center; 
            z-index: 9999;
            font-family: sans-serif;
        `;
        notice.innerHTML = `
            <strong>Offline Mode:</strong> External dependencies unavailable. 
            <a href="/offline-fallback.html" style="color: white; text-decoration: underline;">
                Click here for functional navigation
            </a>
        `;
        body.insertBefore(notice, body.firstChild);
        
        // Adjust body padding to account for notice
        body.style.paddingTop = '50px';
    }
}

console.log('Angular minimal stub loaded');