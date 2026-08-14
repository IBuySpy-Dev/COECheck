/**
 * CSP header regression tests for MUI/Emotion (#655)
 * Source-level assertion avoids loading full Express bootstrap in unit CI.
 */

const fs = require('fs');
const path = require('path');

describe('express CSP style-src', () => {
    const expressConfigPath = path.join(__dirname, '../../../app/config/express.js');
    const clientIndexPath = path.join(__dirname, '../../../app/client/index.html');

    it('given_production_csp_when_configured_then_allows_inline_styles_for_emotion', () => {
        const src = fs.readFileSync(expressConfigPath, 'utf8');
        expect(src).toMatch(/style-src[^"\n]*'unsafe-inline'/);
        expect(src).toMatch(/font-src[^"\n]*data:/);
    });

    it('given_csp_when_configured_then_keeps_self_and_cdn_style_sources', () => {
        const src = fs.readFileSync(expressConfigPath, 'utf8');
        expect(src).toMatch(/style-src 'self'/);
        expect(src).toMatch(/cdn\.jsdelivr\.net/);
        expect(src).toMatch(/fonts\.googleapis\.com/);
    });

    it('given_security_headers_when_configured_then_run_before_static_serve', () => {
        const src = fs.readFileSync(expressConfigPath, 'utf8');
        const cspIdx = src.indexOf("Content-Security-Policy");
        const staticIdx = src.indexOf('express.static(reactBuildPath)');
        expect(cspIdx).toBeGreaterThan(-1);
        expect(staticIdx).toBeGreaterThan(-1);
        expect(cspIdx).toBeLessThan(staticIdx);
    });

    it('given_client_html_when_served_under_csp_then_contains_no_inline_event_handlers', () => {
        const src = fs.readFileSync(clientIndexPath, 'utf8');
        expect(src).not.toMatch(/\son[a-z]+\s*=/i);
    });
});
