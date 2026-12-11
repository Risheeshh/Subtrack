import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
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
          <Route path="*" element={<Navigate replace to="/dashboard" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
