// Test setup file
// Add polyfills for TextEncoder/TextDecoder (required for newer jsdom versions)
const { TextEncoder, TextDecoder } = require('util');
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;

// Polyfill setImmediate for jsdom (required by Winston logger)
if (typeof global.setImmediate === 'undefined') {
  global.setImmediate = (fn, ...args) => setTimeout(fn, 0, ...args);
  global.clearImmediate = (id) => clearTimeout(id);
}

// Don't use jsdom-global since Jest already provides JSDOM environment
// require('jsdom-global')();

// Mock Angular and dependencies
global.angular = {
  module: jest.fn(() => ({
    controller: jest.fn(),
    factory: jest.fn(),
    config: jest.fn(),
    run: jest.fn(),
    filter: jest.fn(),
    constant: jest.fn(),
    provider: jest.fn()
  })),
  element: jest.fn(() => ({
    ready: jest.fn()
  })),
  bootstrap: jest.fn(),
  mock: {
    module: jest.fn(),
    inject: jest.fn()
  },
  copy: jest.fn(obj => JSON.parse(JSON.stringify(obj))),
  extend: jest.fn((dest, src) => Object.assign(dest, src)),
  isUndefined: jest.fn(val => val === undefined),
  isDefined: jest.fn(val => val !== undefined),
  isObject: jest.fn(val => typeof val === 'object' && val !== null),
  isArray: jest.fn(Array.isArray),
  isString: jest.fn(val => typeof val === 'string'),
  forEach: jest.fn((obj, iterator) => {
    if (Array.isArray(obj)) {
      obj.forEach(iterator);
    } else {
      Object.keys(obj).forEach(key => iterator(obj[key], key));
    }
  }),
  toJson: jest.fn(JSON.stringify),
  fromJson: jest.fn(JSON.parse),
  noop: jest.fn()
};

// Mock jQuery
global.$ = global.jQuery = {
  getJSON: jest.fn(() => ({
    then: jest.fn(),
    catch: jest.fn()
  })),
  each: jest.fn(),
  fn: {}
};

// Mock Lodash
global._ = {
  isNullOrUndefined: jest.fn(val => val == null),
  isNumber: jest.fn(val => typeof val === 'number' && !isNaN(val)),
  generateGuid: jest.fn(() => 'test-guid-123'),
  startCase: jest.fn(str => str),
  size: jest.fn(obj => Object.keys(obj || {}).length)
};

// Mock moment
global.moment = jest.fn(() => ({
  calendar: jest.fn(() => 'Test Date'),
  format: jest.fn(() => 'Test Date Formatted'),
  toISOString: jest.fn(() => '2025-08-05T00:00:00.000Z')
}));

// Mock MSAL
global.msal = {
  PublicClientApplication: jest.fn()
};

// Mock GroupFactory used by some controller tests
global.GroupFactory = {
  getData: jest.fn(() => Promise.resolve([
    { id: '1', title: 'Group 1' },
    { id: '2', title: 'Group 2' }
  ])),
  deleteGroup: jest.fn(() => Promise.resolve(true)),
  createGroup: jest.fn(group => Promise.resolve({ id: 'new-id', ...group })),
  updateGroup: jest.fn(group => Promise.resolve(group))
};

// Mock Jasmine for tests that use it
global.jasmine = {
  createSpy: jest.fn().mockImplementation((name) => jest.fn()),
  createSpyObj: jest.fn().mockImplementation((baseName, methodNames) => {
    const obj = {};
    methodNames.forEach(method => {
      obj[method] = jest.fn();
    });
    return obj;
  })
};

// Mock $uibModal service
global.$uibModal = {
  open: jest.fn(() => ({
    result: Promise.resolve('mock-result'),
    opened: Promise.resolve(),
    closed: Promise.resolve(),
    rendered: Promise.resolve()
  }))
};

// Mock $http service
global.$http = jest.fn((config) => {
  const mockResponse = { data: { title: 'Mock UI Data' }, status: 200 };
  return Promise.resolve(mockResponse);
});
global.$http.get = jest.fn((url) => {
  // Mock UI API responses based on URL
  let mockData = { title: 'Default Title', description: 'Default Description' };
  
  if (url.includes('/api/ui/home')) {
    mockData = { title: 'Home Page', description: 'Welcome to NextRung' };
  } else if (url.includes('/api/ui/admin')) {
    mockData = { title: 'Admin Page', description: 'Administration Panel' };
  } else if (url.includes('/api/ui/groups')) {
    mockData = { title: 'Groups Page', description: 'Manage Groups' };
  } else if (url.includes('/api/ui/help')) {
    mockData = { title: 'Help Page', description: 'Help and Support' };
  } else if (url.includes('/api/ui/login')) {
    mockData = { title: 'Login Page', description: 'Microsoft 365 Login' };
  } else if (url.includes('/api/ui/topnav')) {
    mockData = { title: 'Navigation', brand: 'NextRung' };
  } else if (url.includes('/api/ui/group-new-modal')) {
    mockData = { title: 'Create New Group', form: { buttons: { create: 'Create Group' } } };
  } else if (url.includes('/api/ui/group-edit-modal')) {
    mockData = { title: 'Edit Group', form: { buttons: { save: 'Save Changes' } } };
  }
  
  return Promise.resolve({ data: mockData, status: 200 });
});
global.$http.post = jest.fn(() => Promise.resolve({ data: {}, status: 200 }));
global.$http.put = jest.fn(() => Promise.resolve({ data: {}, status: 200 }));
global.$http.delete = jest.fn(() => Promise.resolve({ data: {}, status: 200 }));

// Mock $location service
global.$location = {
  path: jest.fn(),
  search: jest.fn(() => ({})),
  url: jest.fn(),
  protocol: jest.fn(() => 'http'),
  host: jest.fn(() => 'localhost'),
  port: jest.fn(() => 3000),
  absUrl: jest.fn(() => 'http://localhost:3000')
};

// Suppress console.log in tests unless specifically testing it
global.console = {
  ...global.console,
  log: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn()
};

// Mock uuid module (ES module compatibility)
jest.mock('uuid', () => ({
  v4: jest.fn(() => {
    // Generate a valid v4 UUID format
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  })
}), { virtual: true });
