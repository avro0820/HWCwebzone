import React from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { Shield, User, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { logActivity } from '../services/activityService';

export const UserLogin: React.FC = () => {
  const navigate = useNavigate();

  const handleGoogleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      // Check if profile exists, if not create it
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (!userDoc.exists()) {
        await setDoc(doc(db, 'users', user.uid), {
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          role: 'user',
          status: 'pending',
          approvedPlatforms: [],
          createdAt: serverTimestamp()
        });
      }

      toast.success(`Welcome back, ${user.displayName}!`);
      await logActivity(user.uid, user.email || 'Unknown', 'User Login', 'login');
      navigate('/');
    } catch (error) {
      console.error(error);
      toast.error("Authentication failed. Access denied.");
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full"
      >
        <div className="cyber-card p-10 rounded-[2rem] relative overflow-hidden group">
          {/* Animated Background Element */}
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-accent-primary/10 rounded-full blur-3xl group-hover:bg-accent-primary/20 transition-all duration-500"></div>
          
          <div className="relative z-10 text-center">
            <div className="w-20 h-20 bg-accent-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-8 border border-accent-primary/20 shadow-[0_0_30px_var(--accent-glow)]">
              <User size={40} className="text-accent-primary" />
            </div>
            
            <div className="mb-8">
              <h1 className="text-3xl font-black mb-1 tracking-tighter uppercase neon-text">User Terminal</h1>
              <p className="text-[10px] font-mono text-accent-primary/50 uppercase tracking-[0.3em]">Hidden World Society // Node_01</p>
            </div>
            <p className="text-gray-400 font-mono text-xs mb-10 leading-relaxed">
              &gt; Establish secure connection to the reporting database.<br/>
              &gt; Identity verification required for data access.
            </p>

            <button
              onClick={handleGoogleLogin}
              className="cyber-button w-full py-5 rounded-2xl flex items-center justify-center gap-4 group/btn"
            >
              <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
              <span className="font-bold tracking-widest uppercase text-sm">Initialize via Google</span>
              <ArrowRight size={18} className="group-hover/btn:translate-x-1 transition-transform" />
            </button>

            <div className="mt-10 pt-8 border-t border-white/5 flex flex-col gap-4">
              <div className="flex items-center gap-3 text-[10px] text-gray-500 font-mono uppercase tracking-widest justify-center">
                <Shield size={12} className="text-accent-primary" />
                Encrypted Connection Active
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
