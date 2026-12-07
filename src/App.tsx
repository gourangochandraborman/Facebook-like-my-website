import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { useSettings } from '@/context/SettingsContext'
import { RequireAuth } from '@/components/auth/RequireAuth'
import { Skeleton } from '@/components/ui/skeleton'
// Eager — first paint surfaces only. Everything else is a lazy chunk (§65 code splitting).
import LandingPage from '@/pages/Landing'
import LoginPage from '@/pages/Login'

const RegisterPage = lazy(() => import('@/pages/Register'))
const DashboardPage = lazy(() => import('@/pages/Dashboard'))
const FeedPage = lazy(() => import('@/pages/Feed'))
const MyPostsPage = lazy(() => import('@/pages/MyPosts'))
const MembersPage = lazy(() => import('@/pages/Members'))
const CreatePostPage = lazy(() => import('@/pages/CreatePost'))
const SavedPage = lazy(() => import('@/pages/Saved'))
const CoursePlayerPage = lazy(() => import('@/pages/CoursePlayer'))
const NotificationsPage = lazy(() => import('@/pages/Notifications'))
const ActivityTimelinePage = lazy(() => import('@/pages/ActivityTimeline'))
const ProfilePage = lazy(() => import('@/pages/Profile'))
const AccountSettingsPage = lazy(() => import('@/pages/AccountSettings'))
const AdminPage = lazy(() => import('@/pages/Admin'))
const AdminUsersPage = lazy(() => import('@/pages/AdminUsers'))
const AdminRolesPage = lazy(() => import('@/pages/AdminRoles'))
const AdminPostsPage = lazy(() => import('@/pages/AdminPosts'))
const AdminCommentsPage = lazy(() => import('@/pages/AdminComments'))
const AdminNotificationsPage = lazy(() => import('@/pages/AdminNotifications'))
const AdminSearchPage = lazy(() => import('@/pages/AdminSearch'))
const AdminReportsPage = lazy(() => import('@/pages/AdminReports'))
const AdminAnalyticsPage = lazy(() => import('@/pages/AdminAnalytics'))
const AdminReactionsPage = lazy(() => import('@/pages/AdminReactions'))
const AdminMediaPage = lazy(() => import('@/pages/AdminMedia'))
const AdminCmsPage = lazy(() => import('@/pages/AdminCms'))
const AdminHealthPage = lazy(() => import('@/pages/AdminHealth'))
const AdminStoragePage = lazy(() => import('@/pages/AdminStorage'))
const AdminGeneralSettingsPage = lazy(() => import('@/pages/AdminGeneralSettings'))
const AdminAuthSettingsPage = lazy(() => import('@/pages/AdminAuthSettings'))
const AdminSecurityCenterPage = lazy(() => import('@/pages/AdminSecurityCenter'))
const AdminBackupsPage = lazy(() => import('@/pages/AdminBackups'))
const AdminSystemConfigPage = lazy(() => import('@/pages/AdminSystemConfig'))
const AdminMaintenancePage = lazy(() => import('@/pages/AdminMaintenance'))
const AdminApiManagementPage = lazy(() => import('@/pages/AdminApiManagement'))
const AdminFinalizationPage = lazy(() => import('@/pages/AdminFinalization'))
const AdminProfilesPage = lazy(() => import('@/pages/AdminProfiles'))
const DraftsPage = lazy(() => import('@/pages/Drafts'))
const RegistrationControlPage = lazy(() => import('@/pages/security/RegistrationControl'))
const VerificationCenterPage = lazy(() => import('@/pages/security/VerificationCenter'))
const ApplicantReviewPage = lazy(() => import('@/pages/security/ApplicantReview'))
const TrustVaultPage = lazy(() => import('@/pages/security/TrustVault'))
const SecurityAuditPage = lazy(() => import('@/pages/security/SecurityAudit'))
const UserAuditPage = lazy(() => import('@/pages/security/UserAudit'))
const ApplicationStatusPage = lazy(() => import('@/pages/security/ApplicationStatus'))
const DeleteAccountPage = lazy(() => import('@/pages/security/DeleteAccount'))
const NotFoundPage = lazy(() => import('@/pages/NotFound'))
const PrivacyPage = lazy(() => import('@/pages/legal/LegalPages').then((m) => ({ default: m.PrivacyPage })))
const TermsPage = lazy(() => import('@/pages/legal/LegalPages').then((m) => ({ default: m.TermsPage })))

/** §65 — branded boot splash shown while a route chunk loads. */
function RouteFallback() {
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-4" role="status" aria-label="লোড হচ্ছে">
      <div className="flex w-full max-w-xs flex-col items-center gap-4">
        <span className="grid size-12 place-items-center rounded-2xl bg-brand text-xl font-bold text-white shadow-card">
          B
        </span>
        <span className="text-center">
          <span className="block text-sm font-bold tracking-tight text-ink">BTL Connect</span>
          <span className="mt-0.5 block text-[11px] font-medium text-ink-subtle">
            Connect • Learn • Share • Grow
          </span>
        </span>
        <div className="w-full space-y-2 pt-2" aria-hidden="true">
          <Skeleton className="h-8 w-4/5" />
          <Skeleton className="h-8 w-3/5" />
          <Skeleton className="h-8 w-2/5" />
        </div>
      </div>
    </div>
  )
}

function SeoSync() {
  const { platformName, platformDescription, logoUrl } = useSettings()
  useEffect(() => {
    const title = `${platformName} — ${platformDescription}`
    document.title = title
    const setMeta = (selector: string, content: string) => {
      let el = document.querySelector(selector)
      if (!el) {
        el = document.createElement('meta')
        const attr = selector.startsWith('meta[property=') ? 'property' : 'name'
        el.setAttribute(attr, selector.match(/"([^"]+)"/)?.[1] ?? selector.match(/'([^']+)'/)?.[1] ?? '')
        document.head.appendChild(el)
      }
      el.setAttribute('content', content)
    }
    setMeta('meta[name="description"]', platformDescription)
    setMeta('meta[property="og:title"]', title)
    setMeta('meta[property="og:description"]', platformDescription)
    setMeta('meta[property="og:type"]', 'website')
    if (logoUrl) {
      let icon = document.querySelector('link[rel="icon"]') as HTMLLinkElement | null
      if (!icon) {
        icon = document.createElement('link')
        icon.rel = 'icon'
        document.head.appendChild(icon)
      }
      icon.href = logoUrl
      icon.type = 'image/png'
    }
  }, [platformName, platformDescription, logoUrl])
  return null
}

function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])

  return null
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <SeoSync />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/application-status" element={<ApplicationStatusPage />} />

        <Route
          path="/dashboard"
          element={
            <RequireAuth>
              <DashboardPage />
            </RequireAuth>
          }
        />
        <Route
          path="/feed"
          element={
            <RequireAuth>
              <FeedPage />
            </RequireAuth>
          }
        />
        <Route
          path="/my-posts"
          element={
            <RequireAuth>
              <MyPostsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/create"
          element={
            <RequireAuth>
              <CreatePostPage />
            </RequireAuth>
          }
        />
        <Route
          path="/drafts"
          element={
            <RequireAuth>
              <DraftsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/members"
          element={
            <RequireAuth>
              <MembersPage />
            </RequireAuth>
          }
        />
        <Route
          path="/saved"
          element={
            <RequireAuth>
              <SavedPage />
            </RequireAuth>
          }
        />
        <Route
          path="/lesson/:postId"
          element={
            <RequireAuth>
              <CoursePlayerPage />
            </RequireAuth>
          }
        />
        <Route
          path="/notifications"
          element={
            <RequireAuth>
              <NotificationsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/activity"
          element={
            <RequireAuth>
              <ActivityTimelinePage />
            </RequireAuth>
          }
        />
        <Route
          path="/profile"
          element={
            <RequireAuth>
              <ProfilePage />
            </RequireAuth>
          }
        />
        <Route
          path="/settings"
          element={
            <RequireAuth>
              <AccountSettingsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/settings/delete-account"
          element={
            <RequireAuth>
              <DeleteAccountPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin"
          element={
            <RequireAuth adminOnly>
              <AdminPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/users"
          element={
            <RequireAuth adminOnly>
              <AdminUsersPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/profiles"
          element={
            <RequireAuth adminOnly>
              <AdminProfilesPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/roles"
          element={
            <RequireAuth adminOnly>
              <AdminRolesPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/posts"
          element={
            <RequireAuth adminOnly>
              <AdminPostsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/comments"
          element={
            <RequireAuth adminOnly>
              <AdminCommentsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/notifications"
          element={
            <RequireAuth adminOnly>
              <AdminNotificationsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/search"
          element={
            <RequireAuth adminOnly>
              <AdminSearchPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/analytics"
          element={
            <RequireAuth adminOnly>
              <AdminAnalyticsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/reports"
          element={
            <RequireAuth adminOnly>
              <AdminReportsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/reactions"
          element={
            <RequireAuth adminOnly>
              <AdminReactionsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/media"
          element={
            <RequireAuth adminOnly>
              <AdminMediaPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/cms"
          element={
            <RequireAuth adminOnly>
              <AdminCmsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/health"
          element={
            <RequireAuth adminOnly>
              <AdminHealthPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/storage"
          element={
            <RequireAuth adminOnly>
              <AdminStoragePage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/general-settings"
          element={
            <RequireAuth adminOnly>
              <AdminGeneralSettingsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/auth-settings"
          element={
            <RequireAuth adminOnly>
              <AdminAuthSettingsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/security-center"
          element={
            <RequireAuth adminOnly>
              <AdminSecurityCenterPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/backups"
          element={
            <RequireAuth adminOnly>
              <AdminBackupsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/config"
          element={
            <RequireAuth adminOnly>
              <AdminSystemConfigPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/maintenance"
          element={
            <RequireAuth adminOnly>
              <AdminMaintenancePage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/api"
          element={
            <RequireAuth adminOnly>
              <AdminApiManagementPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/finalization"
          element={
            <RequireAuth adminOnly>
              <AdminFinalizationPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/security/registration"
          element={
            <RequireAuth adminOnly>
              <RegistrationControlPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/security"
          element={
            <RequireAuth adminOnly>
              <RegistrationControlPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/security/verification"
          element={
            <RequireAuth adminOnly>
              <VerificationCenterPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/security/verification/:requestId"
          element={
            <RequireAuth adminOnly>
              <ApplicantReviewPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/security/trust-vault"
          element={
            <RequireAuth adminOnly>
              <TrustVaultPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/security/audit"
          element={
            <RequireAuth adminOnly>
              <SecurityAuditPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/users/:userId/audit"
          element={
            <RequireAuth adminOnly>
              <UserAuditPage />
            </RequireAuth>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </>
  )
}
