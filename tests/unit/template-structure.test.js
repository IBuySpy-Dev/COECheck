// =============================================================================
// New UI Integration — Screen Template Structure Tests
// Validates HTML templates follow new UI patterns as they're migrated
// =============================================================================
const fs = require('fs');
const path = require('path');

const TEMPLATES_DIR = path.resolve(__dirname, '../../app/public/app');

describe('Template Structure', () => {
  // -------------------------------------------------------------------------
  // All required templates exist
  // -------------------------------------------------------------------------
  describe('Required Templates', () => {
    const requiredTemplates = [
      'home/home.html',
      'login/login.html',
      'dashboard/assessment-dashboard.html',
      'assessments/new/new-assessment.html',
      'assessments/review/assessment-review.html',
      'assessments/print/assessment-print.html',
      'admin/admin.html',
      'admin/assessment-types/assessment-types.html',
      'help/help.html',
      'layout/sidebar/sidebar.html',
      'layout/top-nav/top-nav.html',
      'layout/footer/footer.html',
    ];

    test.each(requiredTemplates)('%s should exist', (template) => {
      const filepath = path.join(TEMPLATES_DIR, template);
      expect(fs.existsSync(filepath)).toBe(true);
    });
  });

  // -------------------------------------------------------------------------
  // Index.html Layout Structure
  // -------------------------------------------------------------------------
  describe('Index.html Layout', () => {
    let indexContent;

    beforeAll(() => {
      const indexPath = path.resolve(__dirname, '../../app/public/index.html');
      indexContent = fs.readFileSync(indexPath, 'utf-8');
    });

    test('should have page-wrapper container', () => {
      expect(indexContent).toContain('page-wrapper');
    });

    test('should include top-nav template', () => {
      expect(indexContent).toContain('top-nav/top-nav.html');
    });

    test('should include sidebar template', () => {
      expect(indexContent).toContain('sidebar/sidebar.html');
    });

    test('should have ng-view for route rendering', () => {
      expect(indexContent).toContain('ng-view');
    });

    test('should have main-content container', () => {
      expect(indexContent).toContain('main-content');
    });

    test('should include footer template', () => {
      expect(indexContent).toContain('footer/footer.html');
    });
  });

  // -------------------------------------------------------------------------
  // Sidebar Structure
  // -------------------------------------------------------------------------
  describe('Sidebar Template', () => {
    let sidebarContent;

    beforeAll(() => {
      const sidebarPath = path.join(TEMPLATES_DIR, 'layout/sidebar/sidebar.html');
      sidebarContent = fs.readFileSync(sidebarPath, 'utf-8');
    });

    test('should have nav element with sidebar class', () => {
      expect(sidebarContent).toMatch(/class=".*sidebar.*"/);
    });

    test('should have navigation menu items', () => {
      expect(sidebarContent).toContain('nav-link');
      expect(sidebarContent).toContain('nav-item');
    });

    test('should have Dashboard link', () => {
      expect(sidebarContent).toMatch(/Dashboard|Home/);
    });

    test('should have Assessments section', () => {
      expect(sidebarContent).toContain('Assessments');
    });

    test('should have Help link', () => {
      expect(sidebarContent).toContain('Help');
    });

    test('should have mobile close button', () => {
      expect(sidebarContent).toContain('closeSidebar');
    });

    test('should support collapsed state', () => {
      expect(sidebarContent).toContain('collapsed');
    });

    test('should use SidebarController', () => {
      expect(sidebarContent).toContain('SidebarController');
    });
  });

  // -------------------------------------------------------------------------
  // Top Nav Structure
  // -------------------------------------------------------------------------
  describe('Top Nav Template', () => {
    let topnavContent;

    beforeAll(() => {
      const topnavPath = path.join(TEMPLATES_DIR, 'layout/top-nav/top-nav.html');
      topnavContent = fs.readFileSync(topnavPath, 'utf-8');
    });

    test('should have navbar element', () => {
      expect(topnavContent).toMatch(/class=".*navbar.*"/);
    });

    test('should have brand section', () => {
      expect(topnavContent).toContain('navbar-brand');
      expect(topnavContent).toContain('COECheck');
    });

    test('should have search bar', () => {
      expect(topnavContent).toContain('search');
    });

    test('should have user profile dropdown', () => {
      expect(topnavContent).toContain('user-dropdown');
      expect(topnavContent).toContain('dropdown-menu');
    });

    test('should have mobile toggler', () => {
      expect(topnavContent).toContain('navbar-toggler');
    });

    test('should use TopNavController', () => {
      expect(topnavContent).toContain('TopNavController');
    });
  });

  // -------------------------------------------------------------------------
  // Login Template
  // -------------------------------------------------------------------------
  describe('Login Template', () => {
    let loginContent;

    beforeAll(() => {
      const loginPath = path.join(TEMPLATES_DIR, 'login/login.html');
      loginContent = fs.readFileSync(loginPath, 'utf-8');
    });

    test('should have login heading', () => {
      expect(loginContent).toMatch(/Welcome|Login|Sign In/i);
    });

    test('should have login button/action', () => {
      expect(loginContent).toMatch(/login|Login|sign.in/i);
    });
  });
});
