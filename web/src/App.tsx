import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import Layout from './components/Layout'
import BodyPage from './pages/entries/BodyPage'
import LogPage from './pages/entries/LogPage'
import MealsPage from './pages/entries/MealsPage'
import WorkoutsPage, { WorkoutDetailPage, WorkoutEditorPage } from './pages/entries/WorkoutsPage'
import FeedPage from './pages/feed/FeedPage'
import FriendProfilePage from './pages/friends/FriendProfilePage'
import FriendsPage from './pages/friends/FriendsPage'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/progress/DashboardPage'
import RegisterPage from './pages/RegisterPage'
import SettingsPage from './pages/settings/SettingsPage'

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<Layout />}>
          <Route index element={<FeedPage />} />
          <Route path="log" element={<LogPage />}>
            <Route index element={<Navigate to="workouts" replace />} />
            <Route path="workouts" element={<WorkoutsPage />} />
            <Route path="workouts/new" element={<WorkoutEditorPage />} />
            <Route path="workouts/:id/edit" element={<WorkoutEditorPage />} />
            <Route path="meals" element={<MealsPage />} />
            <Route path="body" element={<BodyPage />} />
          </Route>
          <Route path="workouts/:id" element={<WorkoutDetailPage />} />
          <Route path="progress" element={<DashboardPage />} />
          <Route path="progress/*" element={<Navigate to="/progress" replace />} />
          <Route path="friends" element={<FriendsPage />} />
          <Route path="friends/:id" element={<FriendProfilePage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </AuthProvider>
  )
}
