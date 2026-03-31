import React, { useState } from 'react';
import { Template } from '../types';
import { Copy, Check, FileDown, ShieldCheck, Info, Play, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import DOMPurify from 'dompurify';
import { Link } from 'react-router-dom';

interface TemplateCardProps {
  template: Template;
}

export const TemplateCard: React.FC<TemplateCardProps> = ({ template }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    // Strip HTML tags for copying plain text
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = template.text;
    const plainText = tempDiv.textContent || tempDiv.innerText || '';
    
    navigator.clipboard.writeText(plainText);
    setCopied(true);
    toast.success("Payload copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const sanitizedHtml = DOMPurify.sanitize(template.text);

  return (
    <div className="cyber-card p-8 rounded-[2.5rem] group relative overflow-hidden border-accent-primary/10">
      <div className="absolute top-0 right-0 p-6 opacity-5">
        <ShieldCheck size={80} className="text-accent-primary" />
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 mb-8 relative z-10">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-2xl font-black neon-text uppercase tracking-tighter">{template.category}</h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-accent-primary/10 text-accent-primary border border-accent-primary/20 uppercase tracking-widest">
              Protocol v2.4
            </span>
          </div>
          <p className="text-xs font-mono text-gray-500 uppercase tracking-widest">Decrypted Payload Data</p>
        </div>
        
        <div className="flex items-center gap-3 w-full sm:w-auto">
          {template.fileUrl && (
            <a 
              href={template.fileUrl} 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-accent-primary/10 text-accent-primary border border-accent-primary/20 hover:bg-accent-primary/20 transition-all font-mono text-xs uppercase tracking-widest"
            >
              <FileDown size={16} />
              Attachment
            </a>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 relative z-10">
        {/* Copy Text Box */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-[10px] font-mono text-accent-primary uppercase tracking-widest flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-accent-primary animate-pulse"></span>
              Copyable Payload
            </label>
            <button 
              onClick={handleCopy}
              className="cyber-button flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-[10px]"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'COPIED!' : 'COPY TEXT'}
            </button>
          </div>
          <div className="relative group/copy">
            <div 
              className="bg-black/60 p-6 rounded-2xl border border-accent-primary/20 text-gray-300 font-mono text-sm leading-relaxed prose prose-invert prose-sm max-w-none h-64 overflow-y-auto scrollbar-thin scrollbar-thumb-accent-primary/20"
              dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
            />
            <div className="absolute inset-0 bg-accent-primary/5 opacity-0 group-hover/copy:opacity-100 transition-opacity pointer-events-none rounded-2xl" />
          </div>
        </div>

        {/* Execution Protocol Box */}
        <div className="space-y-4">
          <label className="text-[10px] font-mono text-gray-500 uppercase tracking-widest flex items-center gap-2">
            <Info size={14} className="text-accent-primary" />
            Execution Protocol
          </label>
          <div className="bg-accent-primary/5 p-6 rounded-2xl border border-accent-primary/10 h-64 overflow-y-auto scrollbar-thin scrollbar-thumb-accent-primary/10">
            {template.instructions ? (
              <p className="text-sm text-gray-400 font-mono leading-relaxed whitespace-pre-wrap">
                {template.instructions}
              </p>
            ) : (
              <p className="text-sm text-gray-600 font-mono italic">No execution protocol provided for this script.</p>
            )}
          </div>
        </div>
      </div>

      {/* Tutorial and Support */}
      <div className="mt-8 pt-8 border-t border-accent-primary/10 grid grid-cols-1 sm:grid-cols-2 gap-6 relative z-10">
        {template.videoUrl && (
          <a 
            href={template.videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-4 p-4 rounded-2xl bg-red-500/5 border border-red-500/10 hover:bg-red-500/10 transition-all group/video"
          >
            <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center text-red-500 group-hover/video:scale-110 transition-transform">
              <Play size={20} fill="currentColor" />
            </div>
            <div>
              <p className="text-xs font-bold text-red-100 uppercase tracking-widest">Tutorial Video</p>
              <p className="text-[10px] font-mono text-red-500/60 uppercase">Watch operational guide</p>
            </div>
          </a>
        )}

        <Link 
          to="/chat"
          className="flex items-center gap-4 p-4 rounded-2xl bg-accent-primary/5 border border-accent-primary/10 hover:bg-accent-primary/10 transition-all group/support"
        >
          <div className="w-10 h-10 rounded-xl bg-accent-primary/10 flex items-center justify-center text-accent-primary group-hover/support:scale-110 transition-transform">
            <MessageSquare size={20} />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-200 uppercase tracking-widest">Need Support?</p>
            <p className="text-[10px] font-mono text-accent-primary/60 uppercase">Contact system admin</p>
          </div>
        </Link>
      </div>
      
      <div className="mt-6 flex items-center justify-between relative z-10">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-accent-primary animate-pulse" />
          <span className="text-[8px] font-mono text-accent-primary/30 uppercase tracking-widest">System Ready // Hash: {template.id.slice(0, 8)}</span>
        </div>
      </div>
    </div>
  );
};
