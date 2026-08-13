import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import AppLayout from './layouts/AppLayout'
import { useAuth } from '../hooks/useAuth'
import { homePathFor } from './homePath'
import LoginPage from '../modules/auth/LoginPage'
import RegisterPage from '../modules/auth/RegisterPage'
import OverviewPage from '../modules/dashboard/OverviewPage'
import TeamPage from '../modules/dashboard/TeamPage'
import SubscriptionPage from '../modules/dashboard/SubscriptionPage'
import CustomersPage from '../modules/crm/CustomersPage'
import InvoicesPage from '../modules/finance/InvoicesPage'
import OverduePage from '../modules/finance/OverduePage'
import AssistantPage from '../modules/ai-assistant/AssistantPage'
import DocumentsPage from '../modules/documents/DocumentsPage'
import ForecastsPage from '../modules/forecasts/ForecastsPage'
import AutomationsPage from '../modules/automation/AutomationsPage'
import ApprovalsPage from '../modules/operations/ApprovalsPage'
import ProfilePage from '../modules/account/ProfilePage'
import ChangePasswordPage from '../modules/account/ChangePasswordPage'
import RbacPage from '../modules/settings/RbacPage'
import GeneralSettingsPage from '../modules/settings/GeneralSettingsPage'
import PlatformDashboardPage from '../modules/platform/PlatformDashboardPage'
import TenantsPage from '../modules/platform/TenantsPage'
import PlansPage from '../modules/platform/PlansPage'

function ProtectedRoute() {
  const { user, loading } = useAuth()

  if (loading) {
    return <div className="grid min-h-svh place-items-center text-[var(--muted)]">Loading…</div>
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

function HomeRedirect() {
  const { user } = useAuth()
  return <Navigate to={homePathFor(user)} replace />
}

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/app" element={<AppLayout />}>
          <Route index element={<HomeRedirect />} />
          <Route path="dashboard" element={<OverviewPage />} />

          <Route path="operations/automations" element={<AutomationsPage />} />
          <Route path="operations/approvals" element={<ApprovalsPage />} />

          <Route path="ai/assistant" element={<AssistantPage />} />
          <Route path="ai/forecasts" element={<ForecastsPage />} />
          <Route path="ai/documents" element={<DocumentsPage />} />

          <Route path="management/customers" element={<CustomersPage />} />
          <Route path="management/finance/invoices" element={<InvoicesPage />} />
          <Route path="management/finance/overdue" element={<OverduePage />} />
          <Route path="management/team" element={<TeamPage />} />

          <Route path="system/subscription" element={<SubscriptionPage />} />

          <Route path="settings/rbac" element={<RbacPage />} />
          <Route path="settings/general" element={<GeneralSettingsPage />} />

          <Route path="platform/dashboard" element={<PlatformDashboardPage />} />
          <Route path="platform/tenants" element={<TenantsPage />} />
          <Route path="platform/plans" element={<PlansPage />} />

          <Route path="account/profile" element={<ProfilePage />} />
          <Route path="account/change-password" element={<ChangePasswordPage />} />

          {/* Legacy path redirects */}
          <Route path="ai" element={<Navigate to="/app/ai/assistant" replace />} />
          <Route path="documents" element={<Navigate to="/app/ai/documents" replace />} />
          <Route path="forecasts" element={<Navigate to="/app/ai/forecasts" replace />} />
          <Route path="automations" element={<Navigate to="/app/operations/automations" replace />} />
          <Route path="crm/customers" element={<Navigate to="/app/management/customers" replace />} />
          <Route
            path="finance/invoices"
            element={<Navigate to="/app/management/finance/invoices" replace />}
          />
          <Route
            path="finance/overdue"
            element={<Navigate to="/app/management/finance/overdue" replace />}
          />
          <Route path="team" element={<Navigate to="/app/management/team" replace />} />
          <Route path="subscription" element={<Navigate to="/app/system/subscription" replace />} />
          <Route path="profile" element={<Navigate to="/app/account/profile" replace />} />
          <Route
            path="change-password"
            element={<Navigate to="/app/account/change-password" replace />}
          />
        </Route>
      </Route>
      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  )
}
