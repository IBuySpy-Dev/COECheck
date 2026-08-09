'use strict';

const path = require('path');
const {
    resolvePathWithin,
    isSafeRouteKey
} = require('../../../app/utility/safe-path');

describe('safe path handling', () => {
    const baseDir = path.resolve('app', 'config', 'assessment-types');

    it('resolves valid nested paths inside the configured base directory', () => {
        expect(resolvePathWithin(baseDir, 'coecheck', 'schemas', 'schema.json'))
            .toBe(path.join(baseDir, 'coecheck', 'schemas', 'schema.json'));
    });

    it.each([
        ['parent traversal', '..', 'outside.json'],
        ['embedded traversal', 'coecheck/../../outside.json'],
        ['URL-encoded traversal', '%2e%2e%2foutside.json'],
        ['double-encoded traversal', '%252e%252e%252foutside.json'],
        ['backslash traversal', '..\\outside.json'],
        ['absolute path', path.resolve('outside.json')]
    ])('rejects %s', (_label, ...segments) => {
        expect(resolvePathWithin(baseDir, ...segments)).toBeNull();
    });

    it.each([
        'coecheck',
        'assessment-home',
        'page2'
    ])('accepts the safe route key %s', (routeKey) => {
        expect(isSafeRouteKey(routeKey)).toBe(true);
    });

    it.each([
        '../schema',
        '%2e%2e%2fschema',
        '..\\schema',
        '/schema',
        'schema.json',
        ''
    ])('rejects the unsafe route key %s', (routeKey) => {
        expect(isSafeRouteKey(routeKey)).toBe(false);
    });
});