'use strict';

const path = require('path');

const ROUTE_KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function decodePathSegment(segment) {
    let decoded = segment;

    for (let pass = 0; pass < 3; pass += 1) {
        const next = decodeURIComponent(decoded);
        if (next === decoded) {
            break;
        }
        decoded = next;
    }

    return decoded;
}

function resolvePathWithin(baseDir, ...segments) {
    if (!path.isAbsolute(baseDir) || segments.some(segment => typeof segment !== 'string')) {
        return null;
    }

    let decodedSegments;
    try {
        decodedSegments = segments.map(decodePathSegment);
    } catch {
        return null;
    }

    const hasUnsafeSegment = decodedSegments.some((segment) => {
        const normalized = segment.replace(/\\/g, '/');
        const pathParts = normalized.split('/');

        return segment.includes('\0')
            || path.posix.isAbsolute(normalized)
            || path.win32.isAbsolute(segment)
            || pathParts.includes('..');
    });

    if (hasUnsafeSegment) {
        return null;
    }

    const resolvedBase = path.resolve(baseDir);
    const resolvedPath = path.resolve(resolvedBase, ...decodedSegments);
    const relativePath = path.relative(resolvedBase, resolvedPath);

    if (relativePath === '..' || relativePath.startsWith(`..${path.sep}`) || path.isAbsolute(relativePath)) {
        return null;
    }

    return resolvedPath;
}

function isSafeRouteKey(value) {
    return typeof value === 'string' && ROUTE_KEY_PATTERN.test(value);
}

module.exports = {
    resolvePathWithin,
    isSafeRouteKey
};