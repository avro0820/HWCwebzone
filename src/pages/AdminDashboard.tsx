import React, { useState, useEffect } from 'react';
import { 
  collection, 
  onSnapshot, 
  query, 
  orderBy, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  serverTimestamp,
  getDocs,
  limit
} from 'firebase/firestore';
import { db, storage } from '../firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Platform, Template, UserProfile, UpdateLog, ChatMessage, ActivityLog } from '../types';
import { useAuth } from '../context/AuthContext';
import { Navigate } from 'react-router-dom';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Globe, 
  FileText, 
  LayoutDashboard,
  X,
  Check,
  AlertCircle,
  Database,
  Users,
  CheckCircle,
  Clock,
  Shield,
  MessageSquare,
  Send,
  Image as ImageIcon,
  Loader2,
  User,
  Activity,
  Ban,
  Unlock,
  Eye
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { toast } from 'sonner';
import { logActivity } from '../services/activityService';

export const AdminDashboard: React.FC = () => {
  const { user, isAdmin, isModerator, loading: authLoading } = useAuth();
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [chats, setChats] = useState<any[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [adminChatInput, setAdminChatInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'platforms' | 'templates' | 'users' | 'messages' | 'activity'>('platforms');

  // Form states
  const [showPlatformModal, setShowPlatformModal] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [editingPlatform, setEditingPlatform] = useState<Platform | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);

  // Platform Form
  const [platName, setPlatName] = useState('');
  const [platLogo, setPlatLogo] = useState('');
  const [platLink, setPlatLink] = useState('');
  const [platSector, setPlatSector] = useState('');
  const [platExecutionProtocol, setPlatExecutionProtocol] = useState<string[]>([]);

  // Template Form
  const [tempPlatId, setTempPlatId] = useState('');
  const [tempCategory, setTempCategory] = useState('');
  const [tempText, setTempText] = useState('');
  const [tempInstructions, setTempInstructions] = useState('');
  const [tempVideoUrl, setTempVideoUrl] = useState('');
  const [tempFile, setTempFile] = useState<File | null>(null);
  const [tempFileUrl, setTempFileUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!user || !isModerator) return;

    const qPlat = query(collection(db, 'platforms'), orderBy('name', 'asc'));
    const unsubPlat = onSnapshot(qPlat, (snapshot) => {
      setPlatforms(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Platform[]);
    });

    const qTemp = query(collection(db, 'templates'), orderBy('createdAt', 'desc'));
    const unsubTemp = onSnapshot(qTemp, (snapshot) => {
      setTemplates(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Template[]);
    });

    const qUsers = query(collection(db, 'users'), orderBy('email', 'asc'));
    const unsubUsers = onSnapshot(qUsers, (snapshot) => {
      setUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as UserProfile[]);
      setLoading(false);
    });

    const qChats = query(collection(db, 'chats'), orderBy('lastTimestamp', 'desc'));
    const unsubChats = onSnapshot(qChats, (snapshot) => {
      setChats(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const qActivity = query(collection(db, 'activity_logs'), orderBy('timestamp', 'desc'), limit(100));
    const unsubActivity = onSnapshot(qActivity, (snapshot) => {
      setActivityLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as ActivityLog[]);
    });

    return () => {
      unsubPlat();
      unsubTemp();
      unsubUsers();
      unsubChats();
      unsubActivity();
    };
  }, [user, isModerator]);

  useEffect(() => {
    if (!activeChatId) {
      setChatMessages([]);
      return;
    }

    const messagesRef = collection(db, 'chats', activeChatId, 'messages');
    const q = query(messagesRef, orderBy('timestamp', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setChatMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as ChatMessage[]);
    });

    // Mark as read when admin opens the chat
    updateDoc(doc(db, 'chats', activeChatId), { unreadByAdmin: false });

    return unsubscribe;
  }, [activeChatId]);

  if (authLoading) return null;
  if (!user || !isModerator) return <Navigate to="/login" />;

  const handleUpdateUserStatus = async (userId: string, status: 'approved' | 'pending') => {
    try {
      await updateDoc(doc(db, 'users', userId), { status });
      toast.success(`User ${status}`);
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleToggleUserSuspension = async (userId: string, currentStatus: boolean) => {
    try {
      await updateDoc(doc(db, 'users', userId), { isSuspended: !currentStatus });
      toast.success(currentStatus ? "User reactivated" : "User suspended");
    } catch (err) {
      toast.error("Failed to update status");
    }
  };

  const handleDeleteActivityLog = async (logId: string) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'activity_logs', logId));
      toast.success("Log purged");
    } catch (err) {
      toast.error("Failed to purge log");
    }
  };

  const handleSavePlatform = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      name: platName,
      logoUrl: platLogo,
      officialLink: platLink,
      sector: platSector,
      executionProtocol: platExecutionProtocol,
      createdAt: editingPlatform ? editingPlatform.createdAt : serverTimestamp()
    };

    try {
      if (editingPlatform) {
        await updateDoc(doc(db, 'platforms', editingPlatform.id), data);
        if (user) await logActivity(user.uid, user.email || 'Unknown', `Updated platform: ${platName}`, 'admin_action');
        toast.success("Platform updated!");
      } else {
        await addDoc(collection(db, 'platforms'), data);
        if (user) await logActivity(user.uid, user.email || 'Unknown', `Created platform: ${platName}`, 'admin_action');
        toast.success("Platform added!");
      }
      resetPlatForm();
    } catch (err) {
      console.error(err);
      toast.error("Error saving platform");
    }
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    
    try {
      let fileUrl = tempFileUrl;
      
      if (tempFile) {
        const fileRef = ref(storage, `templates/${Date.now()}_${tempFile.name}`);
        const snapshot = await uploadBytes(fileRef, tempFile);
        fileUrl = await getDownloadURL(snapshot.ref);
      }

      const data = {
        platformId: tempPlatId,
        category: tempCategory,
        text: tempText,
        instructions: tempInstructions,
        videoUrl: tempVideoUrl,
        fileUrl: fileUrl,
        createdAt: editingTemplate ? editingTemplate.createdAt : serverTimestamp()
      };

      if (editingTemplate) {
        await updateDoc(doc(db, 'templates', editingTemplate.id), data);
        if (user) await logActivity(user.uid, user.email, `Updated template: ${tempCategory}`, 'admin_action');
        toast.success("Template updated!");
      } else {
        await addDoc(collection(db, 'templates'), data);
        if (user) await logActivity(user.uid, user.email, `Created template: ${tempCategory}`, 'admin_action');
        toast.success("Template added!");
      }
      resetTempForm();
    } catch (err) {
      console.error(err);
      toast.error("Error saving template");
    } finally {
      setUploading(false);
    }
  };

  const handleTogglePlatformAccess = async (userId: string, platformId: string) => {
    const targetUser = users.find(u => u.id === userId);
    if (!targetUser) return;

    const currentPlatforms = targetUser.approvedPlatforms || [];
    const newPlatforms = currentPlatforms.includes(platformId)
      ? currentPlatforms.filter(id => id !== platformId)
      : [...currentPlatforms, platformId];

    try {
      await updateDoc(doc(db, 'users', userId), {
        approvedPlatforms: newPlatforms
      });
      toast.success('Access updated');
    } catch (error) {
      toast.error('Failed to update access');
    }
  };

  const handleUpdateSystemMessage = async (userId: string, message: string) => {
    try {
      await updateDoc(doc(db, 'users', userId), { systemMessage: message });
      toast.success("System message updated");
    } catch (err) {
      toast.error("Failed to update message");
    }
  };

  const handleUpdateUserRole = async (userId: string, role: 'admin' | 'moderator' | 'user') => {
    const targetUser = users.find(u => u.id === userId);
    if (!targetUser) return;

    // Moderators cannot change admin roles or escalate to admin
    if (!isAdmin && (targetUser.role === 'admin' || role === 'admin')) {
      toast.error("Insufficient clearance level");
      return;
    }

    try {
      await updateDoc(doc(db, 'users', userId), { role });
      toast.success(`User role updated to ${role}`);
    } catch (error) {
      toast.error('Failed to update role');
    }
  };

  const resetPlatForm = () => {
    setPlatName('');
    setPlatLogo('');
    setPlatLink('');
    setPlatSector('');
    setPlatExecutionProtocol([
      "Identify the target category matching the security breach.",
      "Execute 'Copy Script' to load the payload into local memory.",
      "Establish a secure link via the official report button.",
      "Inject the payload into the 'Additional Info' field.",
      "Append specific target identifiers for maximum effectiveness."
    ]);
    setEditingPlatform(null);
    setShowPlatformModal(false);
  };

  const resetTempForm = () => {
    setTempPlatId('');
    setTempCategory('');
    setTempText('');
    setTempInstructions('');
    setTempVideoUrl('');
    setTempFile(null);
    setTempFileUrl('');
    setEditingTemplate(null);
    setShowTemplateModal(false);
  };

  const openEditPlatform = (p: Platform) => {
    setEditingPlatform(p);
    setPlatName(p.name);
    setPlatLogo(p.logoUrl);
    setPlatLink(p.officialLink);
    setPlatSector(p.sector || '');
    setPlatExecutionProtocol(p.executionProtocol || [
      "Identify the target category matching the security breach.",
      "Execute 'Copy Script' to load the payload into local memory.",
      "Establish a secure link via the official report button.",
      "Inject the payload into the 'Additional Info' field.",
      "Append specific target identifiers for maximum effectiveness."
    ]);
    setShowPlatformModal(true);
  };

  const openEditTemplate = (t: Template) => {
    setEditingTemplate(t);
    setTempPlatId(t.platformId);
    setTempCategory(t.category);
    setTempText(t.text);
    setTempInstructions(t.instructions || '');
    setTempVideoUrl(t.videoUrl || '');
    setTempFileUrl(t.fileUrl || '');
    setShowTemplateModal(true);
  };

  const handleDeletePlatform = async (id: string) => {
    const platform = platforms.find(p => p.id === id);
    if (window.confirm("Delete this platform and all its templates?")) {
      await deleteDoc(doc(db, 'platforms', id));
      if (platform) await logActivity(user.uid, user.email || 'Unknown', `Deleted platform: ${platform.name}`, 'admin_action');
      templates.filter(t => t.platformId === id).forEach(async (t) => {
        await deleteDoc(doc(db, 'templates', t.id));
      });
      toast.success("Platform deleted");
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    const template = templates.find(t => t.id === id);
    if (window.confirm("Delete this template?")) {
      await deleteDoc(doc(db, 'templates', id));
      if (template) await logActivity(user.uid, user.email || 'Unknown', `Deleted template: ${template.category}`, 'admin_action');
      toast.success("Template deleted");
    }
  };

  const seedDefaultPlatforms = async () => {
    const defaults = [
      { name: 'Facebook', logo: 'https://www.facebook.com/favicon.ico', link: 'https://www.facebook.com/help/report' },
      { name: 'Instagram', logo: 'https://www.instagram.com/static/images/ico/favicon.ico/36b30483518e.ico', link: 'https://help.instagram.com/report' },
      { name: 'TikTok', logo: 'https://s16.tiktokcdn.com/musical/resource/mtact/static/pwa/icon_192.png', link: 'https://support.tiktok.com/en/safety-hc/report-a-problem' },
      { name: 'Snapchat', logo: 'https://www.snapchat.com/favicon.ico', link: 'https://support.snapchat.com/en-US/i-need-help' },
      { name: 'WhatsApp', logo: 'https://static.whatsapp.net/rsrc.php/v3/yP/r/rYZ9At_L99t.png', link: 'https://faq.whatsapp.com/1142481766359885' },
      { name: 'Pinterest', logo: 'https://www.pinterest.com/favicon.ico', link: 'https://help.pinterest.com/en/article/report-something-on-pinterest' },
      { name: 'Google Drive', logo: 'https://ssl.gstatic.com/docs/doclist/images/favicon_v2.ico', link: 'https://support.google.com/docs/answer/2463296' },
      { name: 'YouTube', logo: 'https://www.youtube.com/favicon.ico', link: 'https://www.youtube.com/howyoutubeworks/policies/community-guidelines/reporting-and-enforcement/' },
      { name: 'Discord', logo: 'https://discord.com/assets/847541504914fd867f0e2a6c2f318b63.png', link: 'https://support.discord.com/hc/en-us/articles/360000291932-How-to-Properly-Report-Issues-to-Our-Trust-Safety-Team' },
      { name: 'Telegram', logo: 'https://telegram.org/favicon.ico', link: 'https://telegram.org/faq#q-i-found-something-illegal-on-telegram-how-do-i-take-it-down' },
    ];

    try {
      for (const p of defaults) {
        const exists = platforms.some(plat => plat.name.toLowerCase() === p.name.toLowerCase());
        if (!exists) {
          await addDoc(collection(db, 'platforms'), {
            name: p.name,
            logoUrl: p.logo,
            officialLink: p.link,
            createdAt: serverTimestamp()
          });
        }
      }
      toast.success("Default platforms seeded!");
    } catch (err) {
      console.error(err);
      toast.error("Error seeding platforms");
    }
  };

  const handleAdminSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminChatInput.trim() || !activeChatId || !user) return;

    const text = adminChatInput;
    setAdminChatInput('');

    try {
      const messagesRef = collection(db, 'chats', activeChatId, 'messages');
      await addDoc(messagesRef, {
        senderId: user.uid,
        senderEmail: user.email,
        text,
        timestamp: serverTimestamp(),
        isAdmin: true
      });

      await updateDoc(doc(db, 'chats', activeChatId), {
        lastMessage: text,
        lastTimestamp: serverTimestamp(),
        unreadByUser: true
      });
    } catch (err) {
      console.error(err);
      toast.error("Failed to send message");
    }
  };

  const quillModules = {
    toolbar: [
      ['bold', 'italic'],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      ['clean']
    ],
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#050505]">
      {/* Sidebar */}
      <aside className="w-full md:w-72 bg-black/40 backdrop-blur-xl border-r border-accent-primary/10 flex flex-col z-20">
        <div className="p-8 border-b border-accent-primary/10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-2xl bg-accent-primary/10 flex items-center justify-center border border-accent-primary/20 shadow-[0_0_20px_var(--accent-glow)]">
              <Globe className="text-accent-primary animate-pulse" size={28} />
            </div>
            <div className="flex flex-col leading-none">
              <h1 className="text-lg font-black tracking-widest neon-text uppercase">HIDDEN WORLD</h1>
              <span className="text-[8px] font-mono tracking-[0.4em] text-accent-primary/40">ADMIN_CONSOLE</span>
            </div>
          </div>
          <div className="flex items-center gap-2 mt-4">
            <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
            <p className="text-[8px] font-mono text-gray-500 uppercase tracking-widest">Clearance: Level_Alpha</p>
          </div>
        </div>

        <nav className="flex-1 p-6 space-y-2">
          <button 
            onClick={() => setActiveTab('platforms')}
            className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-300 font-mono text-xs uppercase tracking-widest border ${
              activeTab === 'platforms' 
                ? "bg-accent-primary/10 text-accent-primary border-accent-primary/20 shadow-[0_0_15px_var(--accent-glow)]" 
                : "text-gray-500 border-transparent hover:text-gray-300 hover:bg-white/5"
            }`}
          >
            <Globe size={18} />
            Platforms
          </button>
          <button 
            onClick={() => setActiveTab('templates')}
            className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-300 font-mono text-xs uppercase tracking-widest border ${
              activeTab === 'templates' 
                ? "bg-accent-primary/10 text-accent-primary border-accent-primary/20 shadow-[0_0_15px_var(--accent-glow)]" 
                : "text-gray-500 border-transparent hover:text-gray-300 hover:bg-white/5"
            }`}
          >
            <FileText size={18} />
            Templates
          </button>
          <button 
            onClick={() => setActiveTab('users')}
            className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-300 font-mono text-xs uppercase tracking-widest border ${
              activeTab === 'users' 
                ? "bg-accent-primary/10 text-accent-primary border-accent-primary/20 shadow-[0_0_15px_var(--accent-glow)]" 
                : "text-gray-500 border-transparent hover:text-gray-300 hover:bg-white/5"
            }`}
          >
            <Users size={18} />
            Users
          </button>
          <button 
            onClick={() => setActiveTab('messages')}
            className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-300 font-mono text-xs uppercase tracking-widest border ${
              activeTab === 'messages' 
                ? "bg-accent-primary/10 text-accent-primary border-accent-primary/20 shadow-[0_0_15px_var(--accent-glow)]" 
                : "text-gray-500 border-transparent hover:text-gray-300 hover:bg-white/5"
            }`}
          >
            <div className="relative">
              <MessageSquare size={18} />
              {chats.some(c => c.unreadByAdmin) && (
                <div className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
              )}
            </div>
            Messages
          </button>
          <button 
            onClick={() => setActiveTab('activity')}
            className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-300 font-mono text-xs uppercase tracking-widest border ${
              activeTab === 'activity' 
                ? "bg-accent-primary/10 text-accent-primary border-accent-primary/20 shadow-[0_0_15px_var(--accent-glow)]" 
                : "text-gray-500 border-transparent hover:text-gray-300 hover:bg-white/5"
            }`}
          >
            <Activity size={18} />
            Activity
          </button>
        </nav>

        <div className="p-6 border-t border-accent-primary/10">
          <div className="p-4 rounded-2xl bg-accent-primary/5 border border-accent-primary/10">
            <p className="text-[10px] font-mono text-accent-primary/50 uppercase mb-1">Operator</p>
            <p className="text-xs font-bold text-gray-300 truncate">{user.email}</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-10 overflow-y-auto">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 mb-8">
            <div>
              <h2 className="text-3xl font-black neon-text uppercase tracking-tighter mb-2">
                {activeTab === 'platforms' ? 'Platform Registry' : activeTab === 'templates' ? 'Script Database' : activeTab === 'users' ? 'User Directory' : activeTab === 'messages' ? 'Support Channels' : 'Activity Logs'}
              </h2>
              <p className="text-xs font-mono text-gray-500 uppercase tracking-widest">
                &gt; Accessing encrypted {activeTab} data...
              </p>
            </div>
            
            {activeTab !== 'users' && activeTab !== 'messages' && (
              <button 
                onClick={() => activeTab === 'platforms' ? setShowPlatformModal(true) : setShowTemplateModal(true)}
                className="cyber-button flex items-center gap-3 px-8 py-4 rounded-2xl font-bold"
              >
                <Plus size={20} />
                {activeTab === 'platforms' ? 'REGISTER PLATFORM' : 'INITIALIZE SCRIPT'}
              </button>
            )}
          </div>

          {/* Live Activity Ticker */}
          <div className="mb-12 bg-black/40 backdrop-blur-md border border-accent-primary/10 rounded-2xl p-4 overflow-hidden relative group">
            <div className="absolute top-0 left-0 w-1 h-full bg-accent-primary shadow-[0_0_10px_var(--accent-glow)]"></div>
            <div className="flex items-center gap-4 mb-3">
              <Activity size={14} className="text-accent-primary animate-pulse" />
              <h3 className="text-[10px] font-mono text-accent-primary uppercase tracking-[0.3em] font-black">Live System Activity // Real-Time Feed</h3>
            </div>
            <div className="space-y-2">
              {activityLogs.slice(0, 3).map((log, i) => (
                <motion.div 
                  key={log.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="flex items-center gap-3 text-[10px] font-mono"
                >
                  <span className="text-gray-600">[{log.timestamp?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}]</span>
                  <span className="text-accent-primary/80 uppercase tracking-tighter">{log.userEmail.split('@')[0]}</span>
                  <span className="text-gray-400">&gt;&gt;</span>
                  <span className="text-gray-200 uppercase tracking-widest truncate">{log.action}</span>
                </motion.div>
              ))}
              {activityLogs.length === 0 && (
                <p className="text-[10px] font-mono text-gray-600 italic">Waiting for system events...</p>
              )}
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-accent-primary"></div>
            </div>
          ) : activeTab === 'platforms' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {platforms.map(p => (
                <div key={p.id} className="cyber-card p-6 rounded-3xl group relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEditPlatform(p)} className="p-2 rounded-lg bg-accent-primary/10 text-accent-primary hover:bg-accent-primary/20 border border-accent-primary/20">
                      <Edit2 size={16} />
                    </button>
                    <button onClick={() => handleDeletePlatform(p.id)} className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20">
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-14 h-14 rounded-2xl overflow-hidden border border-accent-primary/10">
                      <img src={p.logoUrl} alt={p.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-100 uppercase tracking-widest neon-text">{p.name}</h3>
                      <p className="text-[10px] font-mono text-gray-500 uppercase tracking-tighter">Node: {p.id.slice(0, 8)}</p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <a href={p.officialLink} target="_blank" rel="noopener noreferrer" className="block text-xs font-mono text-accent-primary hover:underline truncate">
                      {p.officialLink}
                    </a>
                    <div className="pt-4 border-t border-accent-primary/5 flex justify-between items-center">
                      <span className="text-[10px] font-mono text-gray-600 uppercase">Status: Active</span>
                      <span className="text-[10px] font-mono text-gray-600 uppercase">
                        {templates.filter(t => t.platformId === p.id).length} Scripts
                      </span>
                    </div>
                  </div>
                </div>
              ))}
              
              {platforms.length === 0 && (
                <div className="col-span-full cyber-card p-12 rounded-3xl text-center">
                  <Database className="mx-auto text-accent-primary/10 mb-4" size={48} />
                  <p className="text-gray-500 font-mono text-sm mb-6">Database is empty. Initialize default nodes?</p>
                  <button onClick={seedDefaultPlatforms} className="cyber-button px-8 py-3 rounded-xl text-xs">
                    SEED DEFAULTS
                  </button>
                </div>
              )}
            </div>
          ) : activeTab === 'templates' ? (
            <div className="space-y-4">
              {templates.map(t => {
                const platform = platforms.find(p => p.id === t.platformId);
                return (
                  <div key={t.id} className="cyber-card p-6 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 group">
                    <div className="flex items-center gap-5">
                      <div className="w-12 h-12 rounded-xl bg-accent-primary/5 flex items-center justify-center border border-accent-primary/10">
                        {platform ? (
                          <img src={platform.logoUrl} alt="" className="w-8 h-8 object-contain opacity-50" referrerPolicy="no-referrer" />
                        ) : (
                          <FileText className="text-accent-primary/50" size={24} />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-3 mb-1">
                          <h3 className="font-bold text-gray-100 uppercase tracking-widest text-sm">{t.category}</h3>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-accent-primary/10 text-accent-primary border border-accent-primary/20 uppercase">
                            {platform?.name || 'Unknown'}
                          </span>
                        </div>
                        <p className="text-[10px] font-mono text-gray-500 uppercase tracking-tighter">
                          Created: {t.createdAt?.toDate().toLocaleDateString()} | Payload Size: {t.text.length} chars
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 w-full sm:w-auto">
                      <button onClick={() => openEditTemplate(t)} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-accent-primary/10 text-accent-primary border border-accent-primary/20 hover:bg-accent-primary/20 transition-all font-mono text-[10px] uppercase tracking-widest">
                        <Edit2 size={14} />
                        Edit
                      </button>
                      <button onClick={() => handleDeleteTemplate(t.id)} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-all font-mono text-[10px] uppercase tracking-widest">
                        <Trash2 size={14} />
                        Purge
                      </button>
                    </div>
                  </div>
                );
              })}
              {templates.length === 0 && (
                <div className="cyber-card p-20 rounded-3xl text-center">
                  <p className="text-gray-500 font-mono text-sm italic">No scripts found in the current directory.</p>
                </div>
              )}
            </div>
          ) : activeTab === 'users' ? (
            <div className="cyber-card rounded-3xl overflow-hidden border border-accent-primary/10">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-accent-primary/5 border-b border-accent-primary/10">
                      <th className="px-6 py-5 text-[10px] font-mono text-accent-primary uppercase tracking-widest">Operator</th>
                      <th className="px-6 py-5 text-[10px] font-mono text-accent-primary uppercase tracking-widest">Clearance</th>
                      <th className="px-6 py-5 text-[10px] font-mono text-accent-primary uppercase tracking-widest">Status</th>
                      <th className="px-6 py-5 text-[10px] font-mono text-accent-primary uppercase tracking-widest">Node Access</th>
                      <th className="px-6 py-5 text-[10px] font-mono text-accent-primary uppercase tracking-widest">System Message</th>
                      <th className="px-6 py-5 text-[10px] font-mono text-accent-primary uppercase tracking-widest">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-accent-primary/5">
                    {users.map(u => (
                      <tr key={u.id} className="hover:bg-white/5 transition-colors">
                        <td className="px-6 py-5">
                          <div className="font-bold text-gray-200 text-sm">{u.displayName || 'Anonymous'}</div>
                          <div className="text-[10px] font-mono text-gray-500">{u.email}</div>
                        </td>
                        <td className="px-6 py-5">
                          <select 
                            value={u.role}
                            onChange={(e) => handleUpdateUserRole(u.id, e.target.value as 'admin' | 'moderator' | 'user')}
                            className="bg-black/40 border border-accent-primary/20 rounded-lg px-3 py-1.5 text-[10px] font-mono text-accent-primary uppercase tracking-widest outline-none focus:border-accent-primary"
                          >
                            <option value="user" className="bg-gray-900">User</option>
                            <option value="moderator" className="bg-gray-900">Moderator</option>
                            {isAdmin && <option value="admin" className="bg-gray-900">Admin</option>}
                          </select>
                        </td>
                        <td className="px-6 py-5">
                          <button 
                            onClick={() => handleToggleUserSuspension(u.id, u.isSuspended || false)}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[10px] font-mono uppercase tracking-widest transition-all ${
                              u.isSuspended 
                                ? "bg-red-500/10 text-red-400 border-red-500/20" 
                                : "bg-green-500/10 text-green-400 border-green-500/20"
                            }`}
                          >
                            {u.isSuspended ? <Ban size={12} /> : <Unlock size={12} />}
                            {u.isSuspended ? 'Suspended' : 'Active'}
                          </button>
                        </td>
                        <td className="px-6 py-5">
                          <button 
                            onClick={() => handleUpdateUserStatus(u.id, u.status === 'approved' ? 'pending' : 'approved')}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[10px] font-mono uppercase tracking-widest transition-all ${
                              u.status === 'approved' 
                                ? "bg-green-500/10 text-green-400 border-green-500/20" 
                                : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                            }`}
                          >
                            {u.status === 'approved' ? <CheckCircle size={12} /> : <Clock size={12} />}
                            {u.status}
                          </button>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex flex-wrap gap-1.5 max-w-xs">
                            {platforms.map(p => {
                              const isApproved = u.approvedPlatforms?.includes(p.id);
                              return (
                                <button
                                  key={p.id}
                                  onClick={() => handleTogglePlatformAccess(u.id, p.id)}
                                  className={`px-2 py-1 rounded text-[9px] font-mono uppercase tracking-tighter transition-all border ${
                                    isApproved 
                                      ? "bg-accent-primary/20 text-accent-primary border-accent-primary/30" 
                                      : "bg-gray-500/5 text-gray-500 border-gray-500/10 hover:border-gray-500/30"
                                  }`}
                                >
                                  {p.name}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <input 
                            type="text"
                            placeholder="System message..."
                            defaultValue={u.systemMessage || ''}
                            onBlur={(e) => handleUpdateSystemMessage(u.id, e.target.value)}
                            className="bg-black/40 border border-accent-primary/20 rounded-lg px-3 py-1.5 text-[10px] font-mono text-accent-primary outline-none focus:border-accent-primary w-40"
                          />
                        </td>
                        <td className="px-6 py-5">
                          <button 
                            onClick={async () => {
                              // Moderators cannot delete admins
                              if (!isAdmin && u.role === 'admin') {
                                toast.error("Insufficient clearance level");
                                return;
                              }
                              if (window.confirm(`Terminate operator ${u.email}?`)) {
                                await deleteDoc(doc(db, 'users', u.id));
                                toast.success("Operator terminated");
                              }
                            }}
                            className="p-2 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-all"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : activeTab === 'activity' ? (
            <div className="cyber-card rounded-3xl overflow-hidden border border-accent-primary/10">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-accent-primary/5 border-b border-accent-primary/10">
                      <th className="px-6 py-5 text-[10px] font-mono text-accent-primary uppercase tracking-widest">Timestamp</th>
                      <th className="px-6 py-5 text-[10px] font-mono text-accent-primary uppercase tracking-widest">Operator</th>
                      <th className="px-6 py-5 text-[10px] font-mono text-accent-primary uppercase tracking-widest">Action</th>
                      <th className="px-6 py-5 text-[10px] font-mono text-accent-primary uppercase tracking-widest">Location</th>
                      {isAdmin && <th className="px-6 py-5 text-[10px] font-mono text-accent-primary uppercase tracking-widest">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-accent-primary/5">
                    {activityLogs.map(log => (
                      <tr key={log.id} className="hover:bg-white/5 transition-colors">
                        <td className="px-6 py-5 text-[10px] font-mono text-gray-400">
                          {log.timestamp?.toDate().toLocaleString()}
                        </td>
                        <td className="px-6 py-5">
                          <div className="text-xs font-bold text-gray-200">{log.userEmail}</div>
                          <div className="text-[8px] font-mono text-gray-600 uppercase tracking-tighter">ID: {log.userId.slice(0, 8)}...</div>
                        </td>
                        <td className="px-6 py-5">
                          <div className="text-xs text-accent-primary font-mono uppercase tracking-widest">{log.action}</div>
                          <div className="text-[10px] text-gray-500">{log.details}</div>
                        </td>
                        <td className="px-6 py-5">
                          <div className="text-[10px] font-mono text-gray-400">
                            {log.location || 'Unknown'}
                          </div>
                          <div className="text-[8px] font-mono text-gray-600">{log.ip || '0.0.0.0'}</div>
                        </td>
                        {isAdmin && (
                          <td className="px-6 py-5">
                            <button 
                              onClick={() => handleDeleteActivityLog(log.id)}
                              className="p-2 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-all"
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                    {activityLogs.length === 0 && (
                      <tr>
                        <td colSpan={isAdmin ? 5 : 4} className="px-6 py-20 text-center text-gray-600 font-mono text-xs uppercase">
                          No activity logs recorded in the current session.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 h-[600px]">
              {/* Chat List */}
              <div className="lg:col-span-1 cyber-card rounded-3xl overflow-hidden flex flex-col border-accent-primary/10">
                <div className="p-4 border-b border-accent-primary/10 bg-accent-primary/5">
                  <h3 className="text-[10px] font-mono text-accent-primary uppercase tracking-widest">Active Channels</h3>
                </div>
                <div className="flex-1 overflow-y-auto divide-y divide-accent-primary/5">
                  {chats.map(chat => (
                    <button
                      key={chat.id}
                      onClick={() => setActiveChatId(chat.id)}
                      className={`w-full p-4 text-left transition-all hover:bg-white/5 flex items-center gap-4 ${activeChatId === chat.id ? 'bg-accent-primary/10' : ''}`}
                    >
                      <div className="relative">
                        <div className="w-10 h-10 rounded-xl bg-accent-primary/5 flex items-center justify-center border border-accent-primary/10">
                          <User size={20} className="text-accent-primary/50" />
                        </div>
                        {chat.unreadByAdmin && (
                          <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-black animate-pulse"></div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start mb-1">
                          <p className="text-xs font-bold text-gray-200 truncate uppercase tracking-tighter">{chat.userName || chat.userEmail.split('@')[0]}</p>
                          <span className="text-[8px] font-mono text-gray-600">
                            {chat.lastTimestamp?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-[10px] font-mono text-gray-500 truncate">{chat.lastMessage}</p>
                      </div>
                    </button>
                  ))}
                  {chats.length === 0 && (
                    <div className="p-10 text-center">
                      <p className="text-[10px] font-mono text-gray-600 uppercase">No active support requests</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Chat Window */}
              <div className="lg:col-span-2 cyber-card rounded-3xl overflow-hidden flex flex-col border-accent-primary/10">
                {activeChatId ? (
                  <>
                    <div className="p-4 border-b border-accent-primary/10 bg-accent-primary/5 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-accent-primary/10 flex items-center justify-center border border-accent-primary/20">
                          <User size={16} className="text-accent-primary" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-gray-200 uppercase tracking-widest">
                            {chats.find(c => c.id === activeChatId)?.userEmail}
                          </p>
                          <p className="text-[8px] font-mono text-green-500 uppercase tracking-tighter">Secure Link Established</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto p-6 space-y-4">
                      {chatMessages.map(msg => (
                        <div key={msg.id} className={`flex ${msg.isAdmin ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[80%] p-3 rounded-2xl text-[11px] font-mono border ${
                            msg.isAdmin 
                              ? 'bg-red-500/5 border-red-500/20 text-red-100 rounded-tr-none' 
                              : 'bg-accent-primary/5 border-accent-primary/20 text-accent-primary rounded-tl-none'
                          }`}>
                            {msg.text && <p>{msg.text}</p>}
                            {msg.imageUrl && (
                              <img src={msg.imageUrl} alt="Shared" className="max-w-full rounded-lg mt-2" referrerPolicy="no-referrer" />
                            )}
                            <p className="text-[8px] opacity-40 mt-1 text-right">
                              {msg.timestamp?.toDate().toLocaleTimeString()}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <form onSubmit={handleAdminSendMessage} className="p-4 bg-black/40 border-t border-accent-primary/10 flex gap-3">
                      <input
                        type="text"
                        value={adminChatInput}
                        onChange={(e) => setAdminChatInput(e.target.value)}
                        placeholder="TYPE RESPONSE..."
                        className="flex-1 bg-black/40 border border-accent-primary/20 rounded-xl px-4 py-2 text-xs font-mono text-accent-primary outline-none focus:border-accent-primary/50"
                      />
                      <button
                        type="submit"
                        disabled={!adminChatInput.trim()}
                        className="p-2 rounded-xl bg-accent-primary text-black hover:bg-accent-primary/80 transition-all disabled:opacity-50"
                      >
                        <Send size={18} />
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
                    <MessageSquare size={48} className="text-accent-primary/10 mb-4" />
                    <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">No Channel Selected</h3>
                    <p className="text-[10px] font-mono text-gray-600 uppercase max-w-xs">Select a support request from the left to initialize secure communication.</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Platform Modal */}
      <AnimatePresence>
        {showPlatformModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={resetPlatForm}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative cyber-card w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden border border-accent-primary/20"
            >
              <div className="p-6 border-b border-accent-primary/10 flex justify-between items-center bg-accent-primary/5">
                <h2 className="text-xl font-bold text-gray-100 uppercase tracking-widest neon-text">
                  {editingPlatform ? 'Update Node' : 'Register Node'}
                </h2>
                <button onClick={resetPlatForm} className="text-gray-400 hover:text-accent-primary transition-colors">
                  <X size={24} />
                </button>
              </div>
              <form onSubmit={handleSavePlatform} className="p-6 space-y-6">
                <div>
                  <label className="block text-xs font-mono text-accent-primary mb-2 uppercase tracking-widest">Platform Identity</label>
                  <input 
                    type="text" required
                    className="cyber-input w-full px-4 py-3 rounded-xl outline-none text-sm"
                    placeholder="e.g. Instagram"
                    value={platName}
                    onChange={(e) => setPlatName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-accent-primary mb-2 uppercase tracking-widest">Logo Source URL</label>
                  <input 
                    type="url" required
                    className="cyber-input w-full px-4 py-3 rounded-xl outline-none text-sm"
                    placeholder="https://example.com/logo.png"
                    value={platLogo}
                    onChange={(e) => setPlatLogo(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-accent-primary mb-2 uppercase tracking-widest">Official Access Link</label>
                  <input 
                    type="url" required
                    className="cyber-input w-full px-4 py-3 rounded-xl outline-none text-sm"
                    placeholder="https://help.instagram.com/report"
                    value={platLink}
                    onChange={(e) => setPlatLink(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-accent-primary mb-2 uppercase tracking-widest">Sector / Channel Group</label>
                  <input 
                    type="text"
                    className="cyber-input w-full px-4 py-3 rounded-xl outline-none text-sm"
                    placeholder="e.g. Social Media, E-commerce"
                    value={platSector}
                    onChange={(e) => setPlatSector(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-accent-primary mb-2 uppercase tracking-widest">Execution Protocol (One step per line)</label>
                  <textarea 
                    className="cyber-input w-full px-4 py-3 rounded-xl outline-none text-sm h-32 resize-none"
                    placeholder="Enter steps, one per line..."
                    value={platExecutionProtocol.join('\n')}
                    onChange={(e) => setPlatExecutionProtocol(e.target.value.split('\n'))}
                  />
                </div>
                <div className="pt-4">
                  <button 
                    type="submit"
                    className="cyber-button w-full py-4 rounded-2xl font-bold"
                  >
                    {editingPlatform ? 'UPDATE REGISTRY' : 'CONFIRM REGISTRATION'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Template Modal */}
      <AnimatePresence>
        {showTemplateModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={resetTempForm}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative cyber-card w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden border border-accent-primary/20"
            >
              <div className="p-6 border-b border-accent-primary/10 flex justify-between items-center bg-accent-primary/5">
                <h2 className="text-xl font-bold text-gray-100 uppercase tracking-widest neon-text">
                  {editingTemplate ? 'Edit Protocol' : 'New Protocol'}
                </h2>
                <button onClick={resetTempForm} className="text-gray-400 hover:text-accent-primary transition-colors">
                  <X size={24} />
                </button>
              </div>
              <form onSubmit={handleSaveTemplate} className="p-6 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-mono text-accent-primary mb-2 uppercase tracking-widest">Target Platform</label>
                    <select 
                      required
                      className="cyber-input w-full px-4 py-3 rounded-xl outline-none bg-black/40 text-sm"
                      value={tempPlatId}
                      onChange={(e) => setTempPlatId(e.target.value)}
                    >
                      <option value="" className="bg-gray-900">Select Platform</option>
                      {platforms.map(p => (
                        <option key={p.id} value={p.id} className="bg-gray-900">{p.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-accent-primary mb-2 uppercase tracking-widest">Category</label>
                    <input 
                      type="text" required
                      className="cyber-input w-full px-4 py-3 rounded-xl outline-none text-sm"
                      placeholder="e.g. Harassment"
                      value={tempCategory}
                      onChange={(e) => setTempCategory(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-mono text-accent-primary mb-2 uppercase tracking-widest">Tutorial Video URL</label>
                    <input 
                      type="url"
                      className="cyber-input w-full px-4 py-3 rounded-xl outline-none text-sm"
                      placeholder="https://youtube.com/..."
                      value={tempVideoUrl}
                      onChange={(e) => setTempVideoUrl(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-accent-primary mb-2 uppercase tracking-widest">Attachment (Optional)</label>
                    <div className="flex items-center gap-4">
                      <input 
                        type="file"
                        className="hidden"
                        id="template-file"
                        onChange={(e) => setTempFile(e.target.files?.[0] || null)}
                      />
                      <label 
                        htmlFor="template-file"
                        className="flex-1 cursor-pointer cyber-input px-4 py-3 rounded-xl text-sm text-gray-400 flex items-center justify-between hover:border-accent-primary/40 transition-colors"
                      >
                        <span className="truncate">
                          {tempFile ? tempFile.name : (tempFileUrl ? 'Current file attached' : 'Select file to upload...')}
                        </span>
                        <Plus size={18} className="text-accent-primary" />
                      </label>
                      {tempFileUrl && !tempFile && (
                        <button 
                          type="button"
                          onClick={() => setTempFileUrl('')}
                          className="p-3 rounded-xl bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-all"
                        >
                          <Trash2 size={18} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono text-accent-primary mb-2 uppercase tracking-widest">Execution Protocol</label>
                  <textarea 
                    className="cyber-input w-full px-4 py-3 rounded-xl outline-none text-sm h-24 resize-none"
                    placeholder="Step-by-step instructions for this template..."
                    value={tempInstructions}
                    onChange={(e) => setTempInstructions(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-accent-primary mb-2 uppercase tracking-widest">Payload Script</label>
                  <div className="bg-black/40 rounded-xl border border-accent-primary/10 overflow-hidden">
                    <ReactQuill 
                      theme="snow" 
                      value={tempText} 
                      onChange={setTempText}
                      modules={quillModules}
                      className="h-64"
                    />
                  </div>
                </div>
                <div className="pt-8">
                  <button 
                    type="submit"
                    disabled={uploading}
                    className="cyber-button w-full py-4 rounded-2xl font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {uploading ? 'UPLOADING PAYLOAD...' : (editingTemplate ? 'UPDATE PROTOCOL' : 'INITIALIZE PROTOCOL')}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
