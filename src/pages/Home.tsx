import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { Platform } from '../types';
import { PlatformCard } from '../components/PlatformCard';
import { Shield, Search, AlertCircle, MessageSquare, ArrowRight, User, Globe, Terminal } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { logActivity } from '../services/activityService';

export const Home: React.FC = () => {
  const { user, loading: authLoading, isApproved, profile } = useAuth();
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (authLoading || !user) {
      setLoading(false);
      return;
    }

    logActivity(user.uid, user.email || 'Unknown', 'Viewed Home Page', 'page_view');

    const q = query(collection(db, 'platforms'), orderBy('name', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const platformData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Platform[];
      
      // Filter platforms based on user's approved list if not admin
      const filtered = profile?.role === 'admin' 
        ? platformData 
        : platformData.filter(p => profile?.approvedPlatforms?.includes(p.id));

      setPlatforms(filtered);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching platforms:", error);
      setLoading(false);
    });

    return unsubscribe;
  }, [authLoading, profile]);

  const filteredPlatforms = platforms.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const sectors = Array.from(new Set(filteredPlatforms.map(p => p.sector || 'Uncategorized')));

  if (authLoading) return null;

  return (
    <div className="min-h-screen pb-20">
      {/* Hero Section */}
      <section className="py-16 px-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-blue-500/5 blur-3xl rounded-full -top-24 -left-24 w-96 h-96"></div>
        <div className="absolute inset-0 bg-purple-500/5 blur-3xl rounded-full -bottom-24 -right-24 w-96 h-96"></div>
        
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-center mb-6"
          >
            <div className="bg-accent-primary/10 p-5 rounded-3xl text-accent-primary border border-accent-primary/20 shadow-[0_0_30px_var(--accent-glow)]">
              <Globe size={56} className="animate-pulse" />
            </div>
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl sm:text-7xl font-black mb-6 tracking-[0.2em] neon-text uppercase"
          >
            HIDDEN <span className="text-accent-primary">WORLD</span>
            <div className="text-sm font-mono tracking-[0.8em] text-accent-primary/40 mt-2">SOCIETY // ENCRYPTED_DATABASE</div>
          </motion.h1>
          
          {!user ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="cyber-card p-10 rounded-[2.5rem] max-w-2xl mx-auto mb-10 border-accent-primary/20 bg-accent-primary/5"
            >
              <h2 className="text-2xl font-black mb-6 uppercase tracking-widest neon-text">Access Terminal</h2>
              <p className="text-gray-400 font-mono text-sm mb-10 leading-relaxed">
                Welcome to the secure reporting database. Please select your clearance level to proceed with authentication.
              </p>
              <div className="flex flex-col sm:flex-row gap-6 justify-center">
                <Link 
                  to="/user-login" 
                  className="cyber-button px-10 py-5 rounded-2xl flex items-center justify-center gap-3 group"
                >
                  <User size={20} />
                  <span className="font-bold tracking-widest uppercase">User Login</span>
                  <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link 
                  to="/login" 
                  className="px-10 py-5 rounded-2xl border border-white/10 hover:border-red-500/50 hover:bg-red-500/5 text-gray-400 hover:text-red-400 transition-all flex items-center justify-center gap-3 group"
                >
                  <Shield size={20} />
                  <span className="font-bold tracking-widest uppercase">Admin Access</span>
                </Link>
              </div>
            </motion.div>
          ) : !isApproved ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="cyber-card p-8 rounded-3xl max-w-md mx-auto mb-10 border-amber-500/30"
            >
              <div className="flex items-center justify-center gap-3 text-amber-400 mb-4">
                <AlertCircle size={24} />
                <span className="font-bold uppercase tracking-widest">Access Pending</span>
              </div>
              <p className="text-gray-400">Your account is currently under review by the security team. You will receive access once verified.</p>
            </motion.div>
          ) : (
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-lg text-gray-400 mb-10 max-w-2xl mx-auto font-mono"
            >
              &gt; Accessing secure reporting database...
              <br />
              &gt; Verified templates and official links loaded.
            </motion.p>
          )}
          
          {isApproved && (
            <div className="flex flex-col gap-8">
              {profile?.systemMessage && (
                <motion.div 
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-4 p-6 cyber-card rounded-3xl border-accent-primary/30 bg-accent-primary/10 flex items-start gap-6 relative overflow-hidden text-left"
                >
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                    <Shield size={64} className="text-accent-primary" />
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-accent-primary/20 flex items-center justify-center text-accent-primary border border-accent-primary/30 shadow-[0_0_15px_rgba(0,255,255,0.2)] shrink-0">
                    <AlertCircle size={24} />
                  </div>
                  <div className="relative z-10">
                    <h3 className="text-xs font-mono text-accent-primary uppercase tracking-[0.3em] mb-2 font-black">System Directive // Priority Alpha</h3>
                    <p className="text-gray-100 font-mono text-sm leading-relaxed italic">
                      "{profile.systemMessage}"
                    </p>
                  </div>
                </motion.div>
              )}
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 }}
                className="relative max-w-xl mx-auto w-full"
              >
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-accent-primary/50" size={20} />
                <input 
                  type="text" 
                  placeholder="SEARCH DATABASE..."
                  className="w-full pl-12 pr-4 py-4 rounded-2xl cyber-input shadow-lg transition-all font-mono uppercase text-sm tracking-widest"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="flex justify-center"
              >
                <Link 
                  to="/chat" 
                  className="cyber-button px-8 py-4 rounded-2xl flex items-center gap-3 group shadow-[0_0_30px_rgba(0,255,255,0.2)]"
                >
                  <MessageSquare size={20} className="group-hover:scale-110 transition-transform" />
                  <span className="font-bold tracking-[0.2em] uppercase text-xs">Direct Support Chat</span>
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                </Link>
              </motion.div>
            </div>
          )}
        </div>
      </section>

      {/* System Status Bar */}
      <div className="max-w-7xl mx-auto px-4 mb-8">
        <div className="bg-black/40 backdrop-blur-md border border-accent-primary/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-widest text-accent-primary/60">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.5)]"></div>
              <span>SYSTEM_ONLINE</span>
            </div>
            <div className="flex items-center gap-2">
              <Terminal size={12} />
              <span>ENCRYPTION: AES_256_ACTIVE</span>
            </div>
            <div className="hidden md:flex items-center gap-2">
              <Globe size={12} />
              <span>GLOBAL_NODES: {platforms.length}</span>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="hidden lg:block">
              <span className="text-gray-600">IP_ADDR:</span> 192.168.1.101
            </div>
            <div>
              <span className="text-gray-600">LAST_SYNC:</span> {new Date().toLocaleTimeString()}
            </div>
            <div className="flex items-center gap-2 text-accent-primary">
              <Shield size={12} />
              <span>SECURE_SESSION</span>
            </div>
          </div>
        </div>
      </div>

      {/* Platforms Grid */}
      <main className="max-w-7xl mx-auto px-4 mt-12">
        {isApproved ? (
          <>
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="cyber-card p-6 rounded-2xl h-48 animate-pulse" />
                ))}
              </div>
            ) : filteredPlatforms.length > 0 ? (
              <div className="space-y-16">
                {sectors.map(sector => (
                  <div key={sector}>
                    <div className="flex items-center justify-between mb-8 border-b border-accent-primary/20 pb-4">
                      <h2 className="text-xl font-bold tracking-widest uppercase text-accent-primary flex items-center gap-2">
                        <span className="w-2 h-2 bg-accent-primary rounded-full animate-pulse"></span>
                        {sector}
                      </h2>
                      <span className="text-xs font-mono text-accent-primary/50 uppercase tracking-tighter">
                        {filteredPlatforms.filter(p => (p.sector || 'Uncategorized') === sector).length} NODES DETECTED
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                      {filteredPlatforms
                        .filter(p => (p.sector || 'Uncategorized') === sector)
                        .map((platform) => (
                          <PlatformCard key={platform.id} platform={platform} />
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="cyber-card p-12 rounded-3xl text-center max-w-md mx-auto">
                <AlertCircle className="mx-auto text-accent-primary/30 mb-4" size={48} />
                <h3 className="text-xl font-bold mb-2 uppercase tracking-widest">No Nodes Found</h3>
                <p className="text-gray-500 font-mono text-sm">Search query returned zero results from the database.</p>
                <button 
                  onClick={() => setSearchTerm('')}
                  className="mt-6 text-accent-primary font-bold hover:underline uppercase text-xs tracking-widest"
                >
                  Reset Search
                </button>
              </div>
            )}
          </>
        ) : user && (
          <div className="text-center py-20">
            <div className="cyber-card p-12 rounded-3xl max-w-lg mx-auto">
              <Shield className="mx-auto text-accent-primary/20 mb-6" size={64} />
              <h2 className="text-2xl font-bold mb-4 uppercase tracking-widest neon-text">Access Restricted</h2>
              <p className="text-gray-400 font-mono text-sm leading-relaxed">
                Administrative clearance required. Your credentials have been logged. 
                Please wait for a system administrator to verify your identity and assign platform permissions.
              </p>
            </div>
          </div>
        )}
      </main>

      <footer className="max-w-4xl mx-auto px-4 mt-20 text-center border-t border-accent-primary/10 pt-20">
        <div className="cyber-card p-10 rounded-[2.5rem] relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <Shield size={120} />
          </div>
          <h3 className="text-lg font-bold text-accent-primary mb-4 uppercase tracking-[0.3em]">Operational Security</h3>
          <p className="text-gray-400 text-sm leading-relaxed font-mono max-w-xl mx-auto">
            This terminal is monitored. All reporting actions are logged for system integrity. 
            Maintain strict operational security and follow encrypted protocols.
          </p>
        </div>
        <div className="mt-16 mb-10 flex flex-col items-center gap-4">
          <div className="flex items-center gap-4 text-gray-600 text-[10px] font-mono uppercase tracking-[0.3em]">
            <span>&copy; {new Date().getFullYear()} HIDDEN WORLD SOCIETY</span>
            <span className="w-1 h-1 bg-gray-800 rounded-full"></span>
            <span className="text-accent-primary/50">DEVELOPED BY AVRO ROY (ZEIN)</span>
          </div>
          <div className="text-[8px] font-mono text-gray-700 uppercase tracking-widest">
            SYSTEM_VERSION_2.0.5 // ENCRYPTION_LEVEL_AES_256
          </div>
        </div>
      </footer>
    </div>
  );
};
