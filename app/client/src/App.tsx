import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline, CircularProgress, Box } from '@mui/material';
import theme from './theme/theme';
import { AuthProvider } from './auth/AuthProvider';
import { FeatureFlagProvider } from './contexts/FeatureFlagContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import FeatureFlag from './components/common/FeatureFlag';
import ErrorBoundary from './components/common/ErrorBoundary';
import { TelemetryProvider } from './telemetry/TelemetryProvider';
import AppLayout from './components/layout/AppLayout';

// Critical-path routes stay eager so first paint does not wait on a second chunk (#606 LCP).
import Login from './pages/Login';
import Home from './pages/Home';

// Lazy-loaded page components for route-level code splitting
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Help = lazy(() => import('./pages/Help'));
const NewAssessment = lazy(() => import('./pages/NewAssessment'));
const AssessmentReview = lazy(() => import('./pages/AssessmentReview'));
const AssessmentPrint = lazy(() => import('./pages/AssessmentPrint'));
const AssessmentDetail = lazy(() => import('./pages/AssessmentDetail'));
const AssessmentEditor = lazy(() => import('./pages/AssessmentEditor'));
const Admin = lazy(() => import('./pages/Admin'));
const AssessmentTypes = lazy(() => import('./pages/AssessmentTypes'));
const AssessmentTypeEditor = lazy(() => import('./pages/AssessmentTypeEditor'));
const UserManagement = lazy(() => import('./pages/UserManagement'));
const ActivityLog = lazy(() => import('./pages/ActivityLog'));
const SystemSetup = lazy(() => import('./pages/SystemSetup'));
const SystemConfig = lazy(() => import('./pages/SystemConfig'));
const AuthoringToolkit = lazy(() => import('./pages/AuthoringToolkit'));
const AIAssessmentCreator = lazy(() => import('./pages/AIAssessmentCreator'));
const FeatureFlags = lazy(() => import('./pages/FeatureFlags'));
const GroupMappings = lazy(() => import('./pages/GroupMappings'));
const TeamManagement = lazy(() => import('./pages/TeamManagement'));
const GroupCoordinator = lazy(() => import('./pages/GroupCoordinator'));
const GroupDetail = lazy(() => import('./pages/GroupDetail'));
const FaqEditor = lazy(() => import('./pages/FaqEditor'));
const HelpCenter = lazy(() => import('./pages/HelpCenter'));
const SupplierPerformanceHistory = lazy(() => import('./pages/SupplierPerformanceHistory'));

function PageLoader() {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
      <CircularProgress />
    </Box>
  );
}


function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <ErrorBoundary>
        <AuthProvider>
          <FeatureFlagProvider>
          {/* BrowserRouter required: MSAL redirect uses response_mode=fragment;
              HashRouter would consume the auth code as a route (#579). */}
          <BrowserRouter>
            <TelemetryProvider>
            <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/login" element={<Login />} />

              <Route path="/" element={
                <ProtectedRoute>
                  <AppLayout>
                    <Home />
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/dashboard" element={
                <ProtectedRoute>
                  <AppLayout>
                    <Dashboard />
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/assessment/new" element={
                <ProtectedRoute requiredRole="Assessment.Contributor">
                  <AppLayout>
                    <NewAssessment />
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/assessment/:id" element={
                <ProtectedRoute>
                  <AppLayout>
                    <FeatureFlag name="assessment-detail">
                      <AssessmentDetail />
                    </FeatureFlag>
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/assessment/:id/edit" element={
                <ProtectedRoute requiredRole="Assessment.Contributor">
                  <AppLayout>
                    <FeatureFlag name="assessment-editor">
                      <AssessmentEditor />
                    </FeatureFlag>
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/assessment/review/:id" element={
                <ProtectedRoute>
                  <AppLayout>
                    <AssessmentReview />
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/assessment/print/:id" element={
                <ProtectedRoute>
                  <AppLayout>
                    <AssessmentPrint />
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/admin" element={
                <ProtectedRoute requiredRole="Assessment.Admin">
                  <AppLayout>
                    <Admin />
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/admin/types" element={
                <ProtectedRoute requiredRole="Assessment.Admin">
                  <AppLayout>
                    <AssessmentTypes />
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/admin/assessment-types/new" element={
                <ProtectedRoute requiredRole="Assessment.Admin">
                  <AppLayout>
                    <FeatureFlag name="type-editor">
                      <AssessmentTypeEditor />
                    </FeatureFlag>
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/admin/assessment-types/:id/edit" element={
                <ProtectedRoute requiredRole="Assessment.Admin">
                  <AppLayout>
                    <FeatureFlag name="type-editor">
                      <AssessmentTypeEditor />
                    </FeatureFlag>
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/admin/system" element={
                <ProtectedRoute requiredRole="Assessment.Admin">
                  <AppLayout>
                    <FeatureFlag name="system-setup">
                      <SystemSetup />
                    </FeatureFlag>
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/admin/users" element={
                <ProtectedRoute requiredRole="Assessment.Admin">
                  <AppLayout>
                    <FeatureFlag name="user-management">
                      <UserManagement />
                    </FeatureFlag>
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/admin/group-mappings" element={
                <ProtectedRoute requiredRole="Assessment.Admin">
                  <AppLayout>
                    <FeatureFlag name="user-management" fallback={<Navigate to="/" />}>
                      <GroupMappings />
                    </FeatureFlag>
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/admin/teams" element={
                <ProtectedRoute requiredRole="Assessment.Admin">
                  <AppLayout>
                    <FeatureFlag name="user-management" fallback={<Navigate to="/" />}>
                      <TeamManagement />
                    </FeatureFlag>
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/admin/faqs" element={
                <ProtectedRoute requiredRole="Assessment.Admin">
                  <AppLayout>
                    <FaqEditor />
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/admin/config" element={
                <ProtectedRoute requiredRole="Assessment.Admin">
                  <AppLayout>
                    <FeatureFlag name="system-config">
                      <SystemConfig />
                    </FeatureFlag>
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/admin/ai-create" element={
                <ProtectedRoute requiredRole="Assessment.Admin">
                  <AppLayout>
                    <FeatureFlag name="authoring-toolkit">
                      <AIAssessmentCreator />
                    </FeatureFlag>
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/admin/toolkit" element={
                <ProtectedRoute requiredRole="Assessment.Admin">
                  <AppLayout>
                    <FeatureFlag name="authoring-toolkit">
                      <AuthoringToolkit />
                    </FeatureFlag>
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/admin/toolkit/:id" element={
                <ProtectedRoute requiredRole="Assessment.Admin">
                  <AppLayout>
                    <FeatureFlag name="authoring-toolkit">
                      <AuthoringToolkit />
                    </FeatureFlag>
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/admin/activity" element={
                <ProtectedRoute requiredRole="Assessment.Admin">
                  <AppLayout>
                    <FeatureFlag name="activity-log">
                      <ActivityLog />
                    </FeatureFlag>
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/admin/flags" element={
                <ProtectedRoute requiredRole="Assessment.Admin">
                  <AppLayout>
                    <FeatureFlags />
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/help" element={
                <ProtectedRoute>
                  <AppLayout>
                    <Help />
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/faqs" element={
                <ProtectedRoute>
                  <AppLayout>
                    <HelpCenter />
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/help-center" element={
                <ProtectedRoute>
                  <AppLayout>
                    <HelpCenter />
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/supplier-history" element={
                <ProtectedRoute>
                  <AppLayout>
                    <SupplierPerformanceHistory />
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/groups" element={
                <ProtectedRoute requiredRole="Assessment.Contributor">
                  <AppLayout>
                    <GroupCoordinator />
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="/groups/:id" element={
                <ProtectedRoute requiredRole="Assessment.Contributor">
                  <AppLayout>
                    <GroupDetail />
                  </AppLayout>
                </ProtectedRoute>
              } />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </Suspense>
            </TelemetryProvider>
          </BrowserRouter>
          </FeatureFlagProvider>
        </AuthProvider>
      </ErrorBoundary>
    </ThemeProvider>
  );
}

export default App;
