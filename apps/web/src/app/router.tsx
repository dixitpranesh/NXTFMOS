import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthLayout } from '@/shared/layouts/AuthLayout';
import { AppLayout } from '@/shared/layouts/AppLayout';
import { SettingsLayout } from '@/shared/layouts/SettingsLayout';
import { WorkspaceLayout } from '@/features/workspace/layouts/WorkspaceLayout';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { RegisterPage } from '@/features/auth/pages/RegisterPage';
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { ProjectListPage } from '@/features/projects/pages/ProjectListPage';
import { ProjectCreatePage } from '@/features/projects/pages/ProjectCreatePage';
import { ProjectSettingsPage } from '@/features/projects/pages/ProjectSettingsPage';
import { WorkspacePage } from '@/features/workspace/pages/WorkspacePage';
import { RuleManagerPage } from '@/features/admin/rules/pages/RuleManagerPage';
import { MaterialsAdminPage } from '@/features/admin/materials/pages/MaterialsAdminPage';
import { PortalRoute } from '@/features/portal/pages/PortalRoute';
import { BillingPage } from '@/features/billing/pages/BillingPage';
import { MembersPage } from '@/features/settings/pages/MembersPage';
import { OrgSettingsPage } from '@/features/settings/pages/OrgSettingsPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>

        <Route path="/portal/:token" element={<PortalRoute />} />

        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/projects" element={<ProjectListPage />} />
          <Route
            path="/projects/new"
            element={
              <ProtectedRoute permission="projects.create">
                <ProjectCreatePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/rules"
            element={
              <ProtectedRoute permission="rules.manage">
                <RuleManagerPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/materials"
            element={
              <ProtectedRoute permission="materials.manage">
                <MaterialsAdminPage />
              </ProtectedRoute>
            }
          />

          <Route path="/settings" element={<SettingsLayout />}>
            <Route index element={<Navigate to="/settings/org" replace />} />
            <Route
              path="org"
              element={
                <ProtectedRoute permission="org.manage">
                  <OrgSettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="members"
              element={
                <ProtectedRoute permission="org.invite">
                  <MembersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="billing"
              element={
                <ProtectedRoute permission="billing.manage">
                  <BillingPage />
                </ProtectedRoute>
              }
            />
          </Route>
        </Route>

        <Route
          path="/workspace/:projectId"
          element={
            <ProtectedRoute permission="projects.read">
              <WorkspaceLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<WorkspacePage />} />
          <Route
            path="settings"
            element={
              <ProtectedRoute permission="projects.update">
                <ProjectSettingsPage />
              </ProtectedRoute>
            }
          />
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
