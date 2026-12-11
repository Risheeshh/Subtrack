import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route
              element={
                <PlaceholderPage
                  description="Sign in to manage subscriptions."
                  title="Log in"
                />
              }
              path="/login"
            />
            <Route
              element={
                <PlaceholderPage
                  description="Create an account to start tracking subscriptions."
                  title="Register"
                />
              }
              path="/register"
            />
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
                element={
                  <PlaceholderPage
                    description="Manage recurring subscriptions and free trials."
                    title="Subscriptions"
                  />
                }
                path="/subscriptions"
              />
            </Route>
            <Route path="*" element={<Navigate replace to="/dashboard" />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
