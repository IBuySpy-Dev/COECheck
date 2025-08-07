// Test setup file
// Add polyfills for TextEncoder/TextDecoder (required for newer jsdom versions)
const { TextEncoder, TextDecoder } = require('util');
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;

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
