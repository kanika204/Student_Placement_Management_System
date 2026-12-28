import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute, { getHomePathForRole } from './components/ProtectedRoute';
import Layout from './components/Layout';

import LoginPage from './pages/auth/LoginPage';
import NotificationsPage from './pages/NotificationsPage';

import StudentDashboard from './pages/student/StudentDashboard';
import StudentProfilePage from './pages/student/StudentProfilePage';
import StudentDrivesPage from './pages/student/StudentDrivesPage';
import StudentDriveDetailsPage from './pages/student/StudentDriveDetailsPage';
import StudentApplicationsPage from './pages/student/StudentApplicationsPage';
import StudentInterviewsPage from './pages/student/StudentInterviewsPage';

import CompanyDashboard from './pages/company/CompanyDashboard';
import CompanyProfilePage from './pages/company/CompanyProfilePage';
import CompanyDrivesPage from './pages/company/CompanyDrivesPage';
import CompanyDriveFormPage from './pages/company/CompanyDriveFormPage';
import CompanyApplicantsPage from './pages/company/CompanyApplicantsPage';
import CompanyInterviewsPage from './pages/company/CompanyInterviewsPage';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminStudentsPage from './pages/admin/AdminStudentsPage';
import AdminCompaniesPage from './pages/admin/AdminCompaniesPage';
import AdminDrivesPage from './pages/admin/AdminDrivesPage';
import AdminApplicationsPage from './pages/admin/AdminApplicationsPage';
import AdminInterviewsPage from './pages/admin/AdminInterviewsPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-box">Loading SPMS...</div>;
  return <Navigate to={user ? getHomePathForRole(user.role) : '/login'} replace />;
}

function ProtectedLayout({ allowedRoles, children }) {
  return (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/notifications"
          element={
            <ProtectedLayout allowedRoles={['student', 'company', 'admin']}>
              <NotificationsPage />
            </ProtectedLayout>
          }
        />

        {/* Student Portal */}
        <Route
          path="/student/dashboard"
          element={
            <ProtectedLayout allowedRoles={['student']}>
              <StudentDashboard />
            </ProtectedLayout>
          }
        />
        <Route
          path="/student/profile"
          element={
            <ProtectedLayout allowedRoles={['student']}>
              <StudentProfilePage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/student/drives"
          element={
            <ProtectedLayout allowedRoles={['student']}>
              <StudentDrivesPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/student/drives/:id"
          element={
            <ProtectedLayout allowedRoles={['student']}>
              <StudentDriveDetailsPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/student/applications"
          element={
            <ProtectedLayout allowedRoles={['student']}>
              <StudentApplicationsPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/student/interviews"
          element={
            <ProtectedLayout allowedRoles={['student']}>
              <StudentInterviewsPage />
            </ProtectedLayout>
          }
        />

        {/* Company Portal */}
        <Route
          path="/company/dashboard"
          element={
            <ProtectedLayout allowedRoles={['company']}>
              <CompanyDashboard />
            </ProtectedLayout>
          }
        />
        <Route
          path="/company/profile"
          element={
            <ProtectedLayout allowedRoles={['company']}>
              <CompanyProfilePage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/company/drives"
          element={
            <ProtectedLayout allowedRoles={['company']}>
              <CompanyDrivesPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/company/drives/new"
          element={
            <ProtectedLayout allowedRoles={['company']}>
              <CompanyDriveFormPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/company/drives/:id/edit"
          element={
            <ProtectedLayout allowedRoles={['company']}>
              <CompanyDriveFormPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/company/applicants"
          element={
            <ProtectedLayout allowedRoles={['company']}>
              <CompanyApplicantsPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/company/interviews"
          element={
            <ProtectedLayout allowedRoles={['company']}>
              <CompanyInterviewsPage />
            </ProtectedLayout>
          }
        />

        {/* Admin Portal */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedLayout allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedLayout>
          }
        />
        <Route
          path="/admin/students"
          element={
            <ProtectedLayout allowedRoles={['admin']}>
              <AdminStudentsPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/admin/companies"
          element={
            <ProtectedLayout allowedRoles={['admin']}>
              <AdminCompaniesPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/admin/drives"
          element={
            <ProtectedLayout allowedRoles={['admin']}>
              <AdminDrivesPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/admin/drives/new"
          element={
            <ProtectedLayout allowedRoles={['admin']}>
              <CompanyDriveFormPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/admin/drives/:id/edit"
          element={
            <ProtectedLayout allowedRoles={['admin']}>
              <CompanyDriveFormPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/admin/applications"
          element={
            <ProtectedLayout allowedRoles={['admin']}>
              <AdminApplicationsPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/admin/interviews"
          element={
            <ProtectedLayout allowedRoles={['admin']}>
              <AdminInterviewsPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/admin/reports"
          element={
            <ProtectedLayout allowedRoles={['admin']}>
              <AdminReportsPage />
            </ProtectedLayout>
          }
        />

        <Route path="*" element={<RootRedirect />} />
      </Routes>
    </AuthProvider>
  );
}
