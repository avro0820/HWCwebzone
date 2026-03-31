import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Home } from './pages/Home';
import { PlatformDetail } from './pages/PlatformDetail';
import { AdminLogin } from './pages/AdminLogin';
import { AdminDashboard } from './pages/AdminDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { UserLogin } from './pages/UserLogin';
import { Chat } from './pages/Chat';
import { Toaster } from 'sonner';
import { Shield } from 'lucide-react';

const ThemeManager: React.FC = () => {
  const location = useLocation();
  
  useEffect(() => {
    const isAdminRoute = location.pathname.startsWith('/admin') || location.pathname === '/login';
    if (isAdminRoute) {
      document.body.classList.add('admin-theme');
    } else {
      document.body.classList.remove('admin-theme');
    }
  }, [location]);

  return null;
};

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400"></div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/login" />;
  }

  return <>{children}</>;
};

import { motion, AnimatePresence } from 'framer-motion';

const SuspendedPage = () => (
  <div className="min-h-screen flex items-center justify-center p-4">
    <div className="cyber-card p-12 rounded-[2.5rem] text-center max-w-xl mx-auto border-red-500/50 shadow-[0_0_30px_rgba(255,68,68,0.2)]">
      <div className="w-20 h-20 bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto mb-8 border border-red-500/20">
        <Shield size={40} className="text-red-500 animate-pulse" />
      </div>
      <h1 className="text-3xl font-black mb-4 tracking-widest uppercase text-red-500 neon-text">Access Suspended</h1>
      <p className="text-gray-400 mb-8 font-mono text-sm leading-relaxed">
        Your access to the Hidden World Society database has been temporarily revoked due to a security protocol violation. 
        Contact a system administrator for reactivation.
      </p>
      <div className="text-[10px] font-mono text-red-500/50 uppercase tracking-widest">
        Error Code: ERR_AUTH_SUSPENDED_NODE_01
      </div>
    </div>
  </div>
);

const PageWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isSuspended, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent-primary"></div>
      </div>
    );
  }

  if (user && isSuspended && location.pathname !== '/') {
    return <SuspendedPage />;
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Router>
          <ThemeManager />
          <div className="min-h-screen relative">
            <div className="cyber-bg" />
            <Navbar />
            <PageWrapper>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/platform/:id" element={<PlatformDetail />} />
                <Route path="/login" element={<AdminLogin />} />
                <Route path="/user-login" element={<UserLogin />} />
                <Route path="/chat" element={<Chat />} />
                <Route 
                  path="/admin" 
                  element={
                    <ProtectedRoute>
                      <AdminDashboard />
                    </ProtectedRoute>
                  } 
                />
                <Route path="*" element={<Navigate to="/" />} />
              </Routes>
            </PageWrapper>
            <Toaster position="bottom-right" richColors />
          </div>
        </Router>
      </AuthProvider>
    </ErrorBoundary>
  );
}
