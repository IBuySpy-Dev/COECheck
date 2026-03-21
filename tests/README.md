# Tests Directory

This directory contains all tests for the Milepost application, organized by test type and purpose.

## Directory Structure

```
tests/
├── config/           # Test configuration and setup files
│   └── setup.js      # Jest test setup configuration
├── unit/             # Unit tests (Jest)
│   ├── controllers/  # Angular controller tests
│   ├── factories/    # Angular factory/service tests
│   └── filters/      # Angular filter tests
├── integration/      # Integration tests (Jest)
├── ui/              # UI/E2E tests (Playwright)
│   ├── utils/       # Shared test utilities
│   └── *.spec.js    # Playwright test specs
└── manual/          # Manual test scripts and documentation
```

## Running Tests

### Unit Tests (Jest)
```bash
cd app/
npm test                    # Run all unit tests
npm run test:watch          # Run tests in watch mode
npm run test:coverage       # Run tests with coverage report
```

### UI Tests (Playwright)
```bash
cd app/
npm run test:e2e            # Run all UI tests
npm run test:e2e:ui         # Run with Playwright UI
npm run test:e2e:headed     # Run in headed mode
npm run test:e2e:debug      # Run in debug mode
npm run test:e2e:report     # Show test report
```

## Test Types

### Unit Tests
- **Controllers**: Test Angular controller logic and scope interactions
- **Factories**: Test data services and API integrations
- **Filters**: Test data transformation and formatting logic

### Integration Tests
- Cross-component functionality tests
- API integration tests
- Database interaction tests

### UI Tests (Playwright)
- End-to-end user workflows
- Authentication flows
- Page navigation and interactions
- Accessibility testing
- Performance testing

### Manual Tests
- Deployment validation scripts
- Environment-specific test procedures
- Debug utilities

## Configuration

- **Jest Config**: `app/jest.config.js` - Points to `tests/unit/` and `tests/integration/`
- **Playwright Config**: `app/playwright.config.js` - Points to `tests/ui/`
- **Test Setup**: `tests/config/setup.js` - Jest global setup and mocks

## Test Artifacts and Output

All test artifacts are organized in the consolidated `.temp/artifacts/` directory at the repository root:

- **Jest Coverage**: `.temp/artifacts/coverage/`
- **Playwright Reports**: `.temp/artifacts/playwright-report/`
- **Playwright Test Results**: `.temp/artifacts/test-results/`

This keeps temporary test artifacts separate from source code and properly organized according to the project's consolidated `.temp/` structure.

## Best Practices

1. **Unit Tests**: Focus on isolated component testing with proper mocking
2. **Integration Tests**: Test component interactions and data flow
3. **UI Tests**: Test complete user workflows and visual validation
4. **Manual Tests**: Document procedures for complex deployment scenarios

## Notes

- All tests run from the `app/` directory
- Unit tests use Jest with jsdom environment
- UI tests use Playwright with Chrome browser
- Test artifacts are stored in `.temp/artifacts/` (repository root)
- Coverage reports are generated in `.temp/artifacts/coverage/`
