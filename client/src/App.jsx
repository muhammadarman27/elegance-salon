import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import { ROLES } from './utils/constants';

import Home from './pages/Home';
import Contact from './pages/Contact';
import Feedback from './pages/Feedback';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Appointments from './pages/Appointments';
import Clients from './pages/Clients';
import Inventory from './pages/Inventory';
import Staff from './pages/Staff';

const { ADMIN, RECEPTIONIST, STYLIST } = ROLES;

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" toastOptions={{ style: { fontSize: '14px' } }} />
        <Routes>
          {/* ---------- Public website ---------- */}
          <Route element={<PublicLayout />}>
            <Route index element={<Home />} />
            <Route path="contact" element={<Contact />} />
            <Route path="feedback" element={<Feedback />} />
            <Route path="login" element={<Login />} />
          </Route>

          {/* ---------- Staff dashboard (authenticated) ---------- */}
          <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="appointments" element={<Appointments />} />
            <Route path="clients" element={<ProtectedRoute roles={[ADMIN, RECEPTIONIST]}><Clients /></ProtectedRoute>} />
            <Route path="inventory" element={<ProtectedRoute roles={[ADMIN, RECEPTIONIST]}><Inventory /></ProtectedRoute>} />
            <Route path="staff" element={<ProtectedRoute roles={[ADMIN, STYLIST]}><Staff /></ProtectedRoute>} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
