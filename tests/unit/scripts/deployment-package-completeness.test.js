// Static check: every relative require() in the packaged runtime code must
// resolve to a file that the deployment package actually ships.
// Guards against #756, where app/services/ was omitted from 20-build-zip.yml
// and the container crashed at boot with MODULE_NOT_FOUND.
const fs = require('fs');
const path = require('path');

const APP_ROOT = path.resolve(__dirname, '..', '..', '..', 'app');

// Must mirror the staging copy list in .github/workflows/20-build-zip.yml
const PACKAGED_DIRS = ['public', 'config', 'routes', 'middleware', 'utility', 'scripts', 'services'];
const PACKAGED_FILES = ['server.js', 'package.json', 'package-lock.json', 'web.config'];

function walk(dir, out = []) {
    if (!fs.existsSync(dir)) return out;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (entry.name === 'node_modules' || entry.name === 'tests') continue;
            walk(full, out);
        } else if (entry.isFile() && full.endsWith('.js')) {
            out.push(full);
        }
    }
    return out;
}

function packagedJsFiles() {
    const files = [];
    for (const f of PACKAGED_FILES) {
        const full = path.join(APP_ROOT, f);
        if (full.endsWith('.js') && fs.existsSync(full)) files.push(full);
    }
    for (const d of PACKAGED_DIRS) {
        walk(path.join(APP_ROOT, d), files);
    }
    return files;
}

function resolvesOnDisk(fromFile, request) {
    const base = path.resolve(path.dirname(fromFile), request);
    const candidates = [base, `${base}.js`, `${base}.json`, path.join(base, 'index.js')];
    return candidates.some((c) => fs.existsSync(c));
}

function isPackaged(fromFile, request) {
    const target = path.resolve(path.dirname(fromFile), request);
    const rel = path.relative(APP_ROOT, target);
    if (rel.startsWith('..')) return false; // outside app/ entirely
    const top = rel.split(path.sep)[0];
    return PACKAGED_DIRS.includes(top) || PACKAGED_FILES.includes(top);
}

describe('deployment package completeness', () => {
    const files = packagedJsFiles();

    test('packaged runtime files are discovered', () => {
        expect(files.length).toBeGreaterThan(0);
    });

    test('every relative require in packaged code resolves to a packaged path', () => {
        const requireRe = /require\(\s*['"](\.[^'"]+)['"]\s*\)/g;
        const violations = [];

        for (const file of files) {
            const src = fs.readFileSync(file, 'utf8');
            let m;
            while ((m = requireRe.exec(src)) !== null) {
                const request = m[1];
                if (!resolvesOnDisk(file, request)) continue; // dynamic/optional path
                if (!isPackaged(file, request)) {
                    violations.push(
                        `${path.relative(APP_ROOT, file)} requires '${request}' -> not in deployment package`
                    );
                }
            }
        }

        expect(violations).toEqual([]);
    });

    test('services directory is included in the package list', () => {
        // Regression guard for #756 specifically.
        expect(PACKAGED_DIRS).toContain('services');
        expect(fs.existsSync(path.join(APP_ROOT, 'services'))).toBe(true);
    });
});
