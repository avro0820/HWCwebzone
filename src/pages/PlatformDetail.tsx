import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { doc, getDoc, collection, query, where, onSnapshot, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase';
import { Platform, Template, UpdateLog } from '../types';
import { TemplateCard } from '../components/TemplateCard';
import { ArrowLeft, ExternalLink, Info, AlertTriangle, Shield, History, Terminal, MessageSquare, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';

import { logActivity } from '../services/activityService';

export const PlatformDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile, user, isAdmin, isApproved } = useAuth();
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [logs, setLogs] = useState<UpdateLog[]>([]);
  const [loading, setLoading] = useState(true);

  const hasAccess = isAdmin || (isApproved && profile?.approvedPlatforms?.includes(id || ''));

  useEffect(() => {
    if (!id || !profile || !user) return;

    const fetchPlatform = async () => {
      try {
        const docRef = doc(db, 'platforms', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const pData = { id: docSnap.id, ...docSnap.data() } as Platform;
          setPlatform(pData);
          
          // Log activity
          logActivity(
            user.uid,
            user.email || 'unknown',
            'view_platform',
            id,
            pData.name,
            `User entered platform: ${pData.name}`
          );
        } else {
          navigate('/');
        }
      } catch (error) {
        console.error("Error fetching platform:", error);
      }
    };

    fetchPlatform();

    if (!hasAccess) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'templates'), 
      where('platformId', '==', id),
      orderBy('category', 'asc')
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const templateData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Template[];
      setTemplates(templateData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching templates:", error);
      setLoading(false);
    });

    let unsubLogs = () => {};
    if (isAdmin) {
      const qLogs = query(
        collection(db, 'audit_logs'),
        where('platformId', '==', id),
        orderBy('timestamp', 'desc'),
        limit(5)
      );
      
      unsubLogs = onSnapshot(qLogs, (snapshot) => {
        setLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as UpdateLog[]);
      });
    }

    return () => {
      unsubscribe();
      unsubLogs();
    };
  }, [id, navigate, hasAccess]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400"></div>
      </div>
    );
  }

  if (!platform) return null;

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="py-12 px-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-accent-primary/5 blur-3xl rounded-full -top-24 -left-24 w-96 h-96"></div>
        <div className="max-w-5xl mx-auto relative z-10">
          <Link to="/" className="inline-flex items-center gap-2 text-gray-500 hover:text-accent-primary mb-8 transition-colors font-mono text-xs uppercase tracking-widest">
            <ArrowLeft size={14} />
            &lt; Return to Database
          </Link>
          
          <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
            <div className="w-32 h-32 rounded-3xl overflow-hidden border border-accent-primary/20 shadow-[0_0_30px_var(--accent-glow)]">
              <img 
                src={platform.logoUrl} 
                alt={platform.name} 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="text-center md:text-left">
              <h1 className="text-3xl sm:text-5xl font-extrabold mb-4 tracking-tight neon-text uppercase">{platform.name}</h1>
              <p className="text-gray-400 max-w-2xl font-mono text-sm">
                &gt; Loading official reporting protocols for node: <span className="text-accent-primary">{platform.name}</span>
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 mt-10">
        {!hasAccess ? (
          <div className="cyber-card p-12 rounded-3xl text-center max-w-2xl mx-auto">
            <Shield className="mx-auto text-accent-primary/20 mb-6" size={64} />
            <h2 className="text-2xl font-bold mb-4 uppercase tracking-widest neon-text">Access Denied</h2>
            <p className="text-gray-400 mb-8 font-mono text-sm">
              Your credentials lack the necessary clearance level for this platform. 
              Contact a system administrator to elevate your permissions.
            </p>
            <Link 
              to="/" 
              className="cyber-button px-10 py-4 rounded-2xl inline-block"
            >
              RETURN TO BASE
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            {/* Left Column: Official Links */}
            <div className="lg:col-span-1">
              <div className="cyber-card p-8 rounded-3xl sticky top-24">
                <h2 className="text-xl font-bold mb-6 flex items-center gap-2 uppercase tracking-widest text-accent-primary">
                  <ExternalLink size={20} />
                  Direct Link
                </h2>
                <p className="text-xs text-gray-500 mb-8 font-mono leading-relaxed">
                  Establish a direct connection to {platform.name}'s official reporting interface.
                </p>
                <a 
                  href={platform.officialLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cyber-button flex items-center justify-center gap-2 w-full py-5 rounded-2xl"
                >
                  INITIALIZE LINK
                  <ExternalLink size={18} />
                </a>
                
                <div className="mt-10 p-6 bg-accent-primary/5 rounded-2xl border border-accent-primary/10">
                  <div className="flex gap-4 text-accent-primary/70">
                    <AlertTriangle size={20} className="shrink-0" />
                    <div className="text-[10px] leading-relaxed font-mono uppercase tracking-tighter">
                      <span className="font-bold block mb-2 text-accent-primary">Security Advisory:</span>
                      Provide maximum data points (UIDs, timestamps, logs) to ensure successful protocol execution.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Templates */}
            <div className="lg:col-span-2">
              <div className="flex items-center justify-between mb-8 border-b border-accent-primary/20 pb-4">
                <h2 className="text-2xl font-bold flex items-center gap-3 uppercase tracking-widest text-accent-primary">
                  <Info size={24} />
                  Protocols & Sectors
                </h2>
                <span className="text-xs font-mono text-accent-primary/50 uppercase tracking-tighter">{templates.length} SCRIPTS LOADED</span>
              </div>

              {/* Grouped Templates by Sector */}
              {templates.length > 0 ? (
                <div className="space-y-12">
                  {Array.from(new Set(templates.map(t => t.category))).map(category => (
                    <div key={category} className="space-y-6">
                      <div className="flex items-center gap-4">
                        <div className="h-px flex-1 bg-accent-primary/10"></div>
                        <h3 className="text-xs font-mono text-accent-primary uppercase tracking-[0.3em] font-black px-4 py-1 border border-accent-primary/20 rounded-full bg-accent-primary/5">
                          Sector: {category}
                        </h3>
                        <div className="h-px flex-1 bg-accent-primary/10"></div>
                      </div>
                      <div className="grid grid-cols-1 gap-6">
                        {templates.filter(t => t.category === category).map(template => (
                          <TemplateCard key={template.id} template={template} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="cyber-card p-12 rounded-3xl text-center">
                  <p className="text-gray-500 italic font-mono text-sm">No scripts found in the current directory.</p>
                </div>
              )}

              {/* Admin Activity Log */}
              {logs.length > 0 && (
                <div className="mt-16 p-8 cyber-card rounded-3xl border-accent-primary/10 bg-accent-primary/5">
                  <h3 className="font-bold mb-6 uppercase tracking-widest text-accent-primary text-sm flex items-center gap-2">
                    <History size={18} />
                    Recent Admin Activity
                  </h3>
                  <div className="space-y-4">
                    {logs.map((log) => (
                      <div key={log.id} className="flex items-start gap-4 p-4 rounded-2xl bg-black/40 border border-accent-primary/5">
                        <div className={`p-2 rounded-lg ${log.action === 'create' ? 'bg-green-500/10 text-green-400' : log.action === 'update' ? 'bg-blue-500/10 text-blue-400' : 'bg-red-500/10 text-red-400'}`}>
                          <Terminal size={14} />
                        </div>
                        <div>
                          <p className="text-xs text-gray-300 font-mono">
                            <span className="text-accent-primary font-bold uppercase">{log.adminEmail.split('@')[0]}</span>
                            {' '}{log.action}d {log.type}: <span className="text-white">{log.targetName}</span>
                          </p>
                          <p className="text-[10px] text-gray-600 font-mono mt-1">
                            {log.timestamp?.toDate().toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-16 p-8 cyber-card rounded-3xl border-accent-primary/10">
                <h3 className="font-bold mb-6 uppercase tracking-widest text-accent-primary text-sm">Execution Protocol:</h3>
                <ol className="space-y-4">
                  {(platform.executionProtocol || [
                    "Identify the target category matching the security breach.",
                    "Execute 'Copy Script' to load the payload into local memory.",
                    "Establish a secure link via the official report button.",
                    "Inject the payload into the 'Additional Info' field.",
                    "Append specific target identifiers for maximum effectiveness."
                  ]).map((step, i) => (
                    <li key={i} className="flex gap-4 text-xs text-gray-400 font-mono">
                      <span className="text-accent-primary font-bold">{String(i + 1).padStart(2, '0')}</span>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>

              {/* Global Support Box */}
              <div className="mt-12 p-10 cyber-card rounded-[2.5rem] border-accent-primary/20 bg-accent-primary/5 text-center relative overflow-hidden group">
                <div className="absolute inset-0 bg-accent-primary/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                <div className="relative z-10">
                  <div className="w-16 h-16 rounded-3xl bg-accent-primary/10 flex items-center justify-center text-accent-primary mx-auto mb-6 border border-accent-primary/20 shadow-[0_0_20px_rgba(0,255,255,0.1)]">
                    <MessageSquare size={32} />
                  </div>
                  <h3 className="text-xl font-black text-gray-100 uppercase tracking-widest mb-4 neon-text">Still Having Trouble?</h3>
                  <p className="text-gray-400 font-mono text-sm mb-8 max-w-md mx-auto leading-relaxed">
                    If you're unable to execute the protocol or need technical assistance, our support team is available for direct communication.
                  </p>
                  <Link 
                    to="/chat"
                    className="cyber-button px-12 py-5 rounded-2xl inline-flex items-center gap-3 group/btn"
                  >
                    <span className="font-bold tracking-widest uppercase">Open Support Channel</span>
                    <ArrowRight size={20} className="group-hover/btn:translate-x-2 transition-transform" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
