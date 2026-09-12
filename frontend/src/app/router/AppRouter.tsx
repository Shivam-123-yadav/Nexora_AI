import { Routes, Route } from 'react-router-dom'
import ProtectedRoute from '@/components/layout/ProtectedRoute'
import AppShell from '@/components/layout/AppShell'
import Landing from '@/pages/Landing'
import Login from '@/pages/Login'
import Register from '@/pages/Register'
import Dashboard from '@/pages/Dashboard'
import Workspace from '@/pages/Workspace'
import Documents from '@/pages/Documents/index'
import Research from '@/pages/Research/index'
import Coding from '@/pages/Coding'
import ImageStudio from '@/pages/Image'
import Audio from '@/pages/Audio'
import Video from '@/pages/Video'
import Agents from '@/pages/Agents'
import Workflows from '@/pages/Workflows'
import Projects from '@/pages/Projects'
import ProjectDetail from '@/pages/ProjectDetail'
import Billing from '@/pages/Billing'
import Analytics from '@/pages/Analytics'
import Settings from '@/pages/Settings'
import OAuthCallback from '@/pages/OAuthCallback'
import AdminDashboard from '@/pages/Admin'
import AdminRoute from '@/components/layout/AdminRoute'
import Notifications from '@/pages/Notifications'
import Support from '@/pages/Support'

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/auth/callback" element={<OAuthCallback />} />
      <Route path="/admin/*" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
      <Route
        path="/app"
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} handle={{ title: 'Dashboard', subtitle: 'Overview of your work' }} />
        <Route path="workspace" element={<Workspace />} handle={{ title: 'AI Workspace', subtitle: 'Ask Nexora anything' }} />
        <Route path="projects" element={<Projects />} handle={{ title: 'Projects' }} />
        <Route path="projects/:projectId" element={<ProjectDetail />} handle={{ title: 'Project workspace' }} />
        <Route path="documents" element={<Documents />} handle={{ title: 'Documents' }} />
        <Route path="research" element={<Research />} handle={{ title: 'Research' }} />
        <Route path="coding" element={<Coding />} handle={{ title: 'Coding' }} />
        <Route path="image" element={<ImageStudio />} handle={{ title: 'Image' }} />
        <Route path="audio" element={<Audio />} handle={{ title: 'Audio' }} />
        <Route path="video" element={<Video />} handle={{ title: 'Video' }} />
        <Route path="agents" element={<Agents />} handle={{ title: 'Agents' }} />
        <Route path="workflows" element={<Workflows />} handle={{ title: 'Workflows' }} />
        <Route path="analytics" element={<Analytics />} handle={{ title: 'Analytics' }} />
        <Route path="billing" element={<Billing />} handle={{ title: 'Billing' }} />
        <Route path="settings" element={<Settings />} handle={{ title: 'Settings' }} />
        <Route path="notifications" element={<Notifications />} handle={{ title: 'Notifications' }} />
        <Route path="support" element={<Support />} handle={{ title: 'Support' }} />
      </Route>
    </Routes>
  )
}
