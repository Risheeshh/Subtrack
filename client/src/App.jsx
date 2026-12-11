import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import LoginPage from './pages/LoginPage.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import SubscriptionFormPage from './pages/SubscriptionFormPage.jsx';
import SubscriptionsPage from './pages/SubscriptionsPage.jsx';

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
                  <PlaceholderPage
                    description="Your upcoming renewals and spending summary will appear here."
                    title="Dashboard"
                  />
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
