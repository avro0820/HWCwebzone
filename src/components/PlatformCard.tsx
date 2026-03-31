import React from 'react';
import { Link } from 'react-router-dom';
import { Platform } from '../types';
import { ArrowRight, Globe } from 'lucide-react';

interface PlatformCardProps {
  platform: Platform;
}

export const PlatformCard: React.FC<PlatformCardProps> = ({ platform }) => {
  return (
    <Link 
      to={`/platform/${platform.id}`}
      className="cyber-card p-8 rounded-3xl group hover:scale-[1.02] transition-all duration-500 block relative overflow-hidden"
    >
      <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
        <Globe size={80} className="text-accent-primary" />
      </div>
      
      <div className="flex items-center gap-6 mb-8 relative z-10">
        <div className="w-20 h-20 rounded-2xl overflow-hidden border border-accent-primary/20 shadow-[0_0_20px_var(--accent-glow)]">
          <img 
            src={platform.logoUrl} 
            alt={platform.name} 
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            referrerPolicy="no-referrer"
          />
        </div>
        <div>
          <h3 className="text-2xl font-black neon-text uppercase tracking-tighter mb-1">{platform.name}</h3>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">Access Protocol Active</span>
            {platform.sector && (
              <>
                <span className="text-gray-700">•</span>
                <span className="text-[10px] font-mono text-accent-primary uppercase tracking-widest">{platform.sector}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between relative z-10">
        <span className="text-[10px] font-mono text-accent-primary/50 uppercase tracking-widest">Secure Node: {platform.id.slice(0, 8)}</span>
        <div className="w-10 h-10 rounded-full bg-accent-primary/10 flex items-center justify-center text-accent-primary group-hover:bg-accent-primary group-hover:text-bg-dark transition-all duration-300 border border-accent-primary/20">
          <ArrowRight size={20} />
        </div>
      </div>
    </Link>
  );
};
