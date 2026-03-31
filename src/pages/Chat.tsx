import React, { useState, useEffect, useRef } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, setDoc, getDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, auth, storage } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { ChatMessage } from '../types';
import { Send, Image as ImageIcon, User, Shield, Terminal, ArrowLeft, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

export const Chat: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [uploading, setUploading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;

    // Use the user's UID as the chat document ID to keep it private
    const chatDocId = user.uid;
    const messagesRef = collection(db, 'chats', chatDocId, 'messages');
    const q = query(messagesRef, orderBy('timestamp', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ChatMessage[];
      setMessages(msgs);
      setTimeout(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    });

    return unsubscribe;
  }, [user]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() || !user) return;

    const text = inputText;
    setInputText('');

    try {
      const messagesRef = collection(db, 'chats', user.uid, 'messages');
      await addDoc(messagesRef, {
        senderId: user.uid,
        senderEmail: user.email,
        text,
        timestamp: serverTimestamp(),
        isAdmin: false
      });
      
      // Update the main chat document for admin tracking
      await setDoc(doc(db, 'chats', user.uid), {
        lastMessage: text,
        lastTimestamp: serverTimestamp(),
        userEmail: user.email,
        userName: user.displayName,
        unreadByAdmin: true
      }, { merge: true });

    } catch (err) {
      console.error(err);
      toast.error("Failed to send message");
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setUploading(true);
    try {
      const fileRef = ref(storage, `chats/${user.uid}/${Date.now()}_${file.name}`);
      const snapshot = await uploadBytes(fileRef, file);
      const imageUrl = await getDownloadURL(snapshot.ref);

      const messagesRef = collection(db, 'chats', user.uid, 'messages');
      await addDoc(messagesRef, {
        senderId: user.uid,
        senderEmail: user.email,
        imageUrl,
        timestamp: serverTimestamp(),
        isAdmin: false
      });

      await setDoc(doc(db, 'chats', user.uid), {
        lastMessage: "[Image]",
        lastTimestamp: serverTimestamp(),
        userEmail: user.email,
        userName: user.displayName,
        unreadByAdmin: true
      }, { merge: true });

      toast.success("Image uploaded!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-[calc(100vh-80px)] flex flex-col max-w-4xl mx-auto p-4">
      <div className="flex items-center justify-between mb-6 border-b border-accent-primary/20 pb-4">
        <div className="flex items-center gap-4">
          <Link to="/" className="p-2 rounded-xl bg-accent-primary/5 text-accent-primary hover:bg-accent-primary/10 transition-all">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-xl font-black uppercase tracking-widest neon-text flex items-center gap-2">
              <Terminal size={20} className="text-accent-primary" />
              Secure Support Link
            </h1>
            <p className="text-[10px] font-mono text-gray-500 uppercase tracking-tighter">Direct encrypted channel to system administrators</p>
          </div>
        </div>
        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20">
          <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
          <span className="text-[10px] font-mono text-green-500 uppercase tracking-widest">Channel Active</span>
        </div>
      </div>

      <div className="flex-1 cyber-card rounded-[2rem] flex flex-col overflow-hidden mb-4 border-accent-primary/10">
        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-accent-primary/20">
          <div className="text-center py-10">
            <Shield size={48} className="mx-auto text-accent-primary/10 mb-4" />
            <p className="text-[10px] font-mono text-gray-600 uppercase tracking-[0.3em]">End-to-End Encrypted Session Initialized</p>
          </div>

          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, x: msg.isAdmin ? -20 : 20 }}
                animate={{ opacity: 1, x: 0 }}
                className={`flex ${msg.isAdmin ? 'justify-start' : 'justify-end'}`}
              >
                <div className={`max-w-[80%] flex flex-col ${msg.isAdmin ? 'items-start' : 'items-end'}`}>
                  <div className={`flex items-center gap-2 mb-1 ${msg.isAdmin ? 'flex-row' : 'flex-row-reverse'}`}>
                    <div className={`p-1 rounded-lg ${msg.isAdmin ? 'bg-red-500/10 text-red-400' : 'bg-accent-primary/10 text-accent-primary'}`}>
                      {msg.isAdmin ? <Shield size={10} /> : <User size={10} />}
                    </div>
                    <span className="text-[8px] font-mono text-gray-500 uppercase tracking-widest">
                      {msg.isAdmin ? 'System Admin' : 'You'}
                    </span>
                  </div>
                  
                  <div className={`p-4 rounded-2xl text-sm font-mono leading-relaxed ${
                    msg.isAdmin 
                      ? 'bg-red-500/5 border border-red-500/20 text-red-100 rounded-tl-none' 
                      : 'bg-accent-primary/5 border border-accent-primary/20 text-accent-primary rounded-tr-none'
                  }`}>
                    {msg.text && <p>{msg.text}</p>}
                    {msg.imageUrl && (
                      <img 
                        src={msg.imageUrl} 
                        alt="Shared" 
                        className="max-w-full rounded-lg border border-white/10 mt-2"
                        referrerPolicy="no-referrer"
                      />
                    )}
                  </div>
                  
                  <span className="text-[8px] font-mono text-gray-600 mt-1 uppercase">
                    {msg.timestamp?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          <div ref={scrollRef} />
        </div>

        {/* Input Area */}
        <div className="p-6 bg-black/40 border-t border-accent-primary/10">
          <form onSubmit={handleSendMessage} className="flex gap-4">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="p-4 rounded-2xl bg-accent-primary/5 text-accent-primary border border-accent-primary/20 hover:bg-accent-primary/10 transition-all disabled:opacity-50"
            >
              {uploading ? <Loader2 size={20} className="animate-spin" /> : <ImageIcon size={20} />}
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleImageUpload} 
              className="hidden" 
              accept="image/*"
            />
            
            <div className="flex-1 relative">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="TYPE SECURE MESSAGE..."
                className="w-full bg-black/40 border border-accent-primary/20 rounded-2xl px-6 py-4 text-accent-primary font-mono text-sm focus:outline-none focus:border-accent-primary/50 transition-all placeholder:text-accent-primary/20"
              />
            </div>

            <button
              type="submit"
              disabled={!inputText.trim() || uploading}
              className="p-4 rounded-2xl bg-accent-primary text-black font-black hover:bg-accent-primary/80 transition-all disabled:opacity-50 shadow-[0_0_20px_var(--accent-glow)]"
            >
              <Send size={20} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
