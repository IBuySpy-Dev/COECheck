import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import theme from './theme/theme';
import { AuthProvider } from './auth/AuthProvider';
import { FeatureFlagProvider } from './contexts/FeatureFlagContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import FeatureFlag from './components/common/FeatureFlag';
import ErrorBoundary from './components/common/ErrorBoundary';
import AppLayout from './components/layout/AppLayout';
import Login from './pages/Login';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import Help from './pages/Help';
import NewAssessment from './pages/NewAssessment';
import AssessmentReview from './pages/AssessmentReview';
import AssessmentPrint from './pages/AssessmentPrint';
import AssessmentDetail from './pages/AssessmentDetail';
import AssessmentEditor from './pages/AssessmentEditor';
import Admin from './pages/Admin';
import AssessmentTypes from './pages/AssessmentTypes';
import AssessmentTypeEditor from './pages/AssessmentTypeEditor';
import UserManagement from './pages/UserManagement';
import ActivityLog from './pages/ActivityLog';
import SystemSetup from './pages/SystemSetup';
import SystemConfig from './pages/SystemConfig';
import AuthoringToolkit from './pages/AuthoringToolkit';
import FeatureFlags from './pages/FeatureFlags';
import GroupMappings from './pages/GroupMappings';


function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <ErrorBoundary>
        <AuthProvider>
          <FeatureFlagProvider>
          <HashRouter>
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
              <Route path="/admin/config" element={
                <ProtectedRoute requiredRole="Assessment.Admin">
                  <AppLayout>
                    <FeatureFlag name="system-config">
                      <SystemConfig />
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
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </HashRouter>
          </FeatureFlagProvider>
        </AuthProvider>
      </ErrorBoundary>
    </ThemeProvider>
  );
}

export default App;
