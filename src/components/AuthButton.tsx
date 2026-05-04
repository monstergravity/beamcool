import React from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, loginWithGoogle } from '../lib/firebase';
import { LogIn, LogOut, User } from 'lucide-react';
import { cn } from '../lib/utils';

export const AuthButton: React.FC<{ className?: string }> = ({ className }) => {
  const [user, loading] = useAuthState(auth);

  if (loading) return <div className="animate-pulse w-8 h-8 rounded-full bg-slate-700" />;

  if (user) {
    return (
      <div className={cn("flex items-center gap-3 bg-white/5 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10", className)}>
        <img src={user.photoURL || ''} alt="" className="w-6 h-6 rounded border border-white/20" />
        <span className="text-white text-[10px] font-mono font-bold uppercase tracking-widest hidden sm:block">{user.displayName}</span>
        <button onClick={() => auth.signOut()} className="text-slate-500 hover:text-white transition-colors">
          <LogOut size={14} />
        </button>
      </div>
    );
  }

  return (
    <button 
      onClick={loginWithGoogle}
      className={cn("flex items-center gap-2 bg-transparent hover:bg-white/5 border border-white/20 text-white px-4 py-2 rounded-lg font-mono text-[10px] uppercase font-bold tracking-widest transition-all shadow-lg", className)}
    >
      <LogIn size={16} className="text-cyan-400" />
      <span>Identify</span>
    </button>
  );
};
