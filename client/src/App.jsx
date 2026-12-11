import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Spinner from './components/Spinner.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import SubscriptionFormPage from './pages/SubscriptionFormPage.jsx';
import SubscriptionsPage from './pages/SubscriptionsPage.jsx';

const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route element={<LoginPage />} path="/login" />
            <Route element={<RegisterPage />} path="/register" />
            <Route element={<ProtectedRoute />}>
              <Route element={<Navigate replace to="/dashboard" />} index />
              <Route
                element={
                  <Suspense fallback={<Spinner label="Loading dashboard" />}>
                    <DashboardPage />
                  </Suspense>
                }
                path="/dashboard"
              />
              <Route
                element={<SubscriptionFormPage />}
                path="/subscriptions/new"
              />
              <Route
                element={<SubscriptionFormPage />}
                path="/subscriptions/:id/edit"
              />
              <Route element={<SubscriptionsPage />} path="/subscriptions" />
            </Route>
            <Route path="*" element={<Navigate replace to="/dashboard" />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
