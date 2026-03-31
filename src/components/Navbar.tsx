import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Home, LogOut, LogIn, MessageSquare, User, Globe, Terminal } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';

export const Navbar: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/');
  };

  return (
    <nav className="bg-black/40 backdrop-blur-xl border-b border-accent-primary/10 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-20">
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-3 text-accent-primary font-black text-2xl tracking-tighter neon-text uppercase group">
              <div className="w-12 h-12 rounded-2xl bg-accent-primary/10 flex items-center justify-center border border-accent-primary/20 shadow-[0_0_15px_var(--accent-glow)] group-hover:scale-110 transition-transform duration-500">
                <div className="relative">
                  <Globe size={28} className="animate-pulse" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-1 h-1 bg-accent-primary rounded-full animate-ping"></div>
                  </div>
                </div>
              </div>
              <div className="flex flex-col leading-none">
                <span className="text-xl sm:text-2xl tracking-widest">HIDDEN WORLD</span>
                <span className="text-[10px] font-mono tracking-[0.4em] text-accent-primary/60">SOCIETY // ENCRYPTED</span>
              </div>
            </Link>
          </div>
          <div className="flex items-center gap-4 sm:gap-8">
            <Link to="/" className="text-gray-400 hover:text-accent-primary flex flex-col items-center gap-1 font-mono text-[8px] uppercase tracking-widest transition-all">
              <Home size={18} />
              <span className="hidden sm:inline">Home</span>
            </Link>

            {user && (
              <Link to="/chat" className="text-accent-primary/70 hover:text-accent-primary flex flex-col items-center gap-1 font-mono text-[8px] uppercase tracking-widest transition-all animate-pulse">
                <MessageSquare size={18} />
                <span className="hidden sm:inline">Support</span>
              </Link>
            )}

            {isAdmin && (
              <Link to="/admin" className="text-red-400/70 hover:text-red-400 flex flex-col items-center gap-1 font-mono text-[8px] uppercase tracking-widest transition-all">
                <Shield size={18} />
                <span className="hidden sm:inline">Admin Panel</span>
              </Link>
            )}

            {user ? (
              <button 
                onClick={handleLogout}
                className="text-gray-400 hover:text-red-500 flex flex-col items-center gap-1 font-mono text-[8px] uppercase tracking-widest transition-all"
              >
                <LogOut size={18} />
                <span className="hidden sm:inline">Logout</span>
              </button>
            ) : (
              <div className="flex items-center gap-4">
                <Link to="/user-login" className="cyber-button px-4 py-2 rounded-lg flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest transition-all">
                  <User size={14} />
                  User Login
                </Link>
                <Link to="/login" className="text-gray-400 hover:text-red-400 flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest transition-all border-l border-white/10 pl-4">
                  <Shield size={14} />
                  Admin
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};
