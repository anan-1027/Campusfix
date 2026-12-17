import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import ProtectedRoute from './ProtectedRoute'
import AppLayout from '../components/layout/AppLayout'
import { ROLES } from '../utils/constants'
import { DEFAULT_HOME } from '../utils/navigation'
import { useAuth } from '../hooks/useAuth'

// Auth
import Login from '../pages/auth/Login'
import Register from '../pages/auth/Register'
import { ForgotPassword, ResetPassword } from '../pages/auth/PasswordPages'
import { NotFound } from '../components/common/NotFound'

// User
import UserDashboard from '../pages/user/UserDashboard'
import MyComplaints from '../pages/user/MyComplaints'
import ComplaintForm from '../pages/user/ComplaintForm'
import ScanQR from '../pages/user/ScanQR'
import ComplaintDetailsPage from '../pages/shared/ComplaintDetailsPage'

// Manager
import ManagerDashboard from '../pages/manager/ManagerDashboard'
import ManagerComplaints from '../pages/manager/ManagerComplaints'

// Technician
import TechnicianDashboard from '../pages/technician/TechnicianDashboard'
import TechnicianComplaints from '../pages/technician/TechnicianComplaints'
import TechnicianComplaintDetail from '../pages/technician/TechnicianComplaintDetail'

// Admin
import AdminDashboard from '../pages/admin/AdminDashboard'
import AdminUsers from '../pages/admin/AdminUsers'
import AdminDepartments from '../pages/admin/AdminDepartments'
import AdminBuildings from '../pages/admin/AdminBuildings'
import AdminRooms from '../pages/admin/AdminRooms'
import AdminAssets from '../pages/admin/AdminAssets'
import AssetDetails from '../pages/admin/AssetDetails'
import AdminQRGeneration from '../pages/admin/AdminQRGeneration'

// Shared
import Profile from '../pages/shared/Profile'

function HomeRedirect() {
  const { user, isAuthenticated } = useAuth()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <Navigate to={DEFAULT_HOME[user.role] || '/user/dashboard'} replace />
}

/** QR deep-link: /complaints/new?asset=… → canonical user route (keeps query). */
function ComplaintFormRedirect() {
  const location = useLocation()
  return <Navigate to={`/user/complaints/new${location.search}`} replace />
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* QR deep-link (also reachable without the /user prefix) */}
      <Route path="/complaints/new" element={<ComplaintFormRedirect />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<HomeRedirect />} />
          <Route path="/profile" element={<Profile />} />

          {/* User / Faculty / Staff */}
          <Route path="/user">
            <Route path="dashboard" element={<UserDashboard />} />
            <Route path="complaints">
              <Route index element={<MyComplaints />} />
              <Route path="new" element={<ComplaintForm />} />
              <Route path=":id" element={<ComplaintDetailsPage backTo="/user/complaints" />} />
            </Route>
            <Route path="scan-qr" element={<ScanQR />} />
          </Route>

          {/* Department Manager */}
          <Route path="/manager" element={<ProtectedRoute roles={[ROLES.MANAGER, ROLES.ADMIN]} />}>
            <Route path="dashboard" element={<ManagerDashboard />} />
            <Route path="complaints">
              <Route index element={<ManagerComplaints />} />
              <Route
                path=":id"
                element={<ComplaintDetailsPage backTo="/manager/complaints" />}
              />
            </Route>
          </Route>

          {/* Technician */}
          <Route path="/technician" element={<ProtectedRoute roles={[ROLES.TECHNICIAN, ROLES.ADMIN]} />}>
            <Route path="dashboard" element={<TechnicianDashboard />} />
            <Route path="complaints">
              <Route index element={<TechnicianComplaints />} />
              <Route path=":id" element={<TechnicianComplaintDetail />} />
            </Route>
          </Route>

          {/* Administrator */}
          <Route path="/admin" element={<ProtectedRoute roles={[ROLES.ADMIN]} />}>
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="departments" element={<AdminDepartments />} />
            <Route path="buildings" element={<AdminBuildings />} />
            <Route path="rooms" element={<AdminRooms />} />
            <Route path="assets">
              <Route index element={<AdminAssets />} />
              <Route path=":id" element={<AssetDetails />} />
            </Route>
            <Route path="qr" element={<AdminQRGeneration />} />
          </Route>

          {/* Legacy-friendly redirects */}
          <Route path="/dashboard" element={<HomeRedirect />} />
          <Route path="/my-complaints" element={<Navigate to="/user/complaints" replace />} />
          <Route path="/scan-qr" element={<Navigate to="/user/scan-qr" replace />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
