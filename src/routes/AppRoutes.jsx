import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from '../layout/AppLayout.jsx'
import Dashboard from '../pages/Dashboard.jsx'
import Courses from '../pages/Courses.jsx'
import CourseDetails from '../pages/CourseDetails.jsx'
import Tasks from '../pages/Tasks.jsx'
import TaskDetails from '../pages/TaskDetails.jsx'
import Profile from '../pages/Profile.jsx'
import NotFound from '../pages/NotFound.jsx'
import { LoadingState, useApp } from '../Components.jsx'

/* "/" sends the student to the landing page chosen in Profile settings */
function Landing() {
  const { profile } = useApp()
  if (!profile) return <LoadingState text="Loading your planner…" />
  return <Navigate to={`/${profile.landing || 'overview'}`} replace />
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Landing />} />
        <Route path="overview" element={<Dashboard />} />
        <Route path="dashboard" element={<Navigate to="/overview" replace />} />
        <Route path="courses" element={<Courses />} />
        <Route path="courses/:id" element={<CourseDetails />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="tasks/:id" element={<TaskDetails />} />
        <Route path="profile" element={<Profile />} />
        <Route path="settings" element={<Navigate to="/profile" replace />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}