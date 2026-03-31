import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth } from '../firebase';
import { Shield, Lock, Mail, AlertCircle, Terminal } from 'lucide-react';
import { motion } from 'framer-motion';
import { logActivity } from '../services/activityService';

export const AdminLogin: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      await logActivity(result.user.uid, result.user.email || 'Unknown', 'Admin Login (Email)', 'login');
      navigate('/admin');
    } catch (err: any) {
      setError(err.message || 'Failed to login');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      await logActivity(result.user.uid, result.user.email || 'Unknown', 'Admin Login (Google)', 'login');
      navigate('/admin');
    } catch (err: any) {
      setError(err.message || 'Failed to login with Google');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 bg-blue-500/5 blur-3xl rounded-full -top-24 -left-24 w-96 h-96"></div>
      <div className="absolute inset-0 bg-purple-500/5 blur-3xl rounded-full -bottom-24 -right-24 w-96 h-96"></div>
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full cyber-card rounded-3xl overflow-hidden relative z-10"
      >
        <div className="p-8 text-center border-b border-accent-primary/20 bg-accent-primary/5">
          <div className="bg-accent-primary/10 w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6 border border-accent-primary/20 shadow-[0_0_30px_var(--accent-glow)]">
            <Shield size={40} className="text-accent-primary" />
          </div>
          <h1 className="text-3xl font-black neon-text tracking-tighter uppercase mb-2">ACCESS PORTAL</h1>
          <p className="text-gray-500 font-mono text-xs uppercase tracking-widest">Secure Administrative Gateway</p>
        </div>

        <div className="p-8">
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl mb-8 flex items-start gap-3 font-mono text-xs uppercase tracking-widest leading-relaxed">
              <AlertCircle size={18} className="shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-[10px] font-mono text-gray-500 mb-2 uppercase tracking-widest">Credential: Email</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-accent-primary/50" size={18} />
                <input 
                  type="email" 
                  required
                  className="w-full pl-12 pr-4 py-4 rounded-2xl cyber-input font-mono text-sm uppercase tracking-widest"
                  placeholder="USER@SYSTEM.LOCAL"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-mono text-gray-500 mb-2 uppercase tracking-widest">Credential: Keyphrase</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-accent-primary/50" size={18} />
                <input 
                  type="password" 
                  required
                  className="w-full pl-12 pr-4 py-4 rounded-2xl cyber-input font-mono text-sm uppercase tracking-widest"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button 
              type="submit"
              disabled={loading}
              className="w-full cyber-button py-5 rounded-2xl font-black uppercase tracking-[0.2em] text-sm disabled:opacity-50 flex items-center justify-center gap-3"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                  AUTHENTICATING...
                </>
              ) : (
                <>
                  <Terminal size={18} />
                  INITIALIZE SESSION
                </>
              )}
            </button>
          </form>

          <div className="relative my-10">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-accent-primary/10"></div>
            </div>
            <div className="relative flex justify-center text-[10px]">
              <span className="px-4 bg-[#0a0a0c] text-gray-600 font-mono uppercase tracking-widest">Alternative Auth</span>
            </div>
          </div>

          <button 
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full bg-white/5 border border-white/10 text-gray-300 py-4 rounded-2xl font-mono text-xs uppercase tracking-widest hover:bg-white/10 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
          >
            <img src="https://www.google.com/favicon.ico" alt="Google" className="w-4 h-4 grayscale opacity-70 group-hover:opacity-100 transition-opacity" />
            Google Identity Protocol
          </button>
        </div>

        <div className="p-6 bg-blue-500/5 border-t border-blue-500/10 text-center">
          <p className="text-[10px] font-mono text-gray-600 uppercase tracking-widest">
            Unauthorized access is strictly prohibited.
            <br />
            All sessions are monitored and logged.
          </p>
        </div>
      </motion.div>
    </div>
  );
};
