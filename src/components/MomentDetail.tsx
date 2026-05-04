import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Heart, Star, Zap, Trash2, MapPin, Share2, Globe, Clock, Loader2 } from 'lucide-react';
import { Moment } from '../types';
import { auth, db } from '../lib/firebase';
import { doc, updateDoc, deleteDoc, increment } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/utils';

interface MomentDetailProps {
  moment: Moment | null;
  onClose: () => void;
  onLocate?: (moment: Moment) => void;
}

export const MomentDetail: React.FC<MomentDetailProps> = ({ moment, onClose, onLocate }) => {
  const isOwner = auth.currentUser?.uid === moment?.userId;
  const [isDeleting, setIsDeleting] = React.useState(false);

  const sendGift = async (type: string) => {
    if (!moment || !auth.currentUser) return;
    try {
      await updateDoc(doc(db, 'moments', moment.id), {
        giftCount: increment(1)
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `moments/${moment.id}`);
    }
  };

  const handleDelete = async () => {
    if (!moment || !auth.currentUser) return;
    console.log('Attempting delete:', moment.id, 'by user:', auth.currentUser.uid, 'owner:', moment.userId);
    if (!window.confirm("ARE YOU SURE YOU WANT TO TERMINATE THIS BEAM?")) return;

    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, 'moments', moment.id));
      onClose();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `moments/${moment.id}`);
    } finally {
      setIsDeleting(false);
    }
  };

  if (!moment) return null;

  return (
    <AnimatePresence>
      {moment && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          />
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-y-0 right-0 z-50 w-full sm:w-[480px] glass-dark shadow-2xl flex flex-col border-l border-white/10"
          >
            {/* Media Canvas */}
            <div className="relative aspect-[3/4] bg-black group overflow-hidden">
              {moment.mediaType === 'video' ? (
                <video 
                  src={moment.mediaUrl} 
                  className="w-full h-full object-cover" 
                  autoPlay 
                  loop 
                  muted 
                  playsInline
                />
              ) : (
                <img src={moment.mediaUrl || (moment as any).imageUrl} className="w-full h-full object-cover" alt="" />
              )}
              
              <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#010103] to-transparent" />
              <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#010103]/80 to-transparent" />

              <button 
                onClick={onClose}
                disabled={isDeleting}
                className="absolute top-8 right-8 w-12 h-12 bg-white/10 hover:bg-white text-white hover:text-black rounded-2xl backdrop-blur-xl transition-all border border-white/10 flex items-center justify-center disabled:opacity-50"
              >
                <X size={20} />
              </button>

              <div className="absolute bottom-8 left-8 right-8">
                <div className="flex items-center gap-4 mb-3">
                  <img src={moment.userPhoto} className="w-10 h-10 rounded-full border-2 border-white shadow-xl" alt="" />
                  <div className="flex flex-col">
                    <span className="text-white font-bold text-lg tracking-tight leading-none">{moment.userName}</span>
                    <span className="text-cyan-400 font-mono text-[10px] uppercase tracking-widest mt-1 opacity-80">{moment.city || 'EARTH_COORDS'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar space-y-8">
              <div className="space-y-4">
                <div className="flex items-center gap-6 text-slate-500 font-mono text-[10px] uppercase tracking-[0.2em] border-b border-white/5 pb-4">
                  <div className="flex items-center gap-2">
                    <MapPin size={12} className="text-cyan-400" />
                    <span>{moment.lat.toFixed(2)}, {moment.lng.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock size={12} className="text-purple-400" />
                    <span>Active_Signal</span>
                  </div>
                </div>
                <p className="text-white/80 text-lg leading-relaxed font-light italic">
                  "{moment.caption}"
                </p>
              </div>

              {/* Interaction Grid */}
              <div className="grid grid-cols-3 gap-3">
                <GiftButton 
                  icon={<Star size={20} />} 
                  label="AURORA" 
                  color="bg-cyan-500" 
                  disabled={isDeleting}
                  onClick={() => sendGift('aurora')} 
                />
                <GiftButton 
                  icon={<Zap size={20} />} 
                  label="HYPER" 
                  color="bg-purple-600" 
                  disabled={isDeleting}
                  onClick={() => sendGift('hyper')} 
                />
                <GiftButton 
                  icon={<Heart size={20} />} 
                  label="ENERGY" 
                  color="bg-pink-500" 
                  disabled={isDeleting}
                  onClick={() => sendGift('energy')} 
                />
              </div>

              {/* Data Visualization */}
              <div className="glass bg-white/[0.02] p-6 rounded-3xl space-y-4 border border-white/5">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">Total_Gifts</p>
                    <h4 className="text-4xl font-bold text-white tracking-tighter">{moment.giftCount}</h4>
                  </div>
                  <Globe size={32} className="text-cyan-400/20" />
                </div>
                <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(moment.giftCount * 2, 100)}%` }}
                    className="h-full bg-gradient-to-r from-cyan-400 to-purple-500 shadow-[0_0_10px_rgba(34,211,238,0.5)]"
                  />
                </div>
              </div>
            </div>

            {/* Footer Footer */}
            <div className="p-8 border-t border-white/5 bg-black/40 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => onLocate?.(moment)}
                  className="p-3 hover:bg-white/5 rounded-xl text-cyan-400 hover:text-white transition-all"
                  title="Locate Signal"
                >
                  <Globe size={20} />
                </button>
                <button className="p-3 hover:bg-white/5 rounded-xl text-slate-400 hover:text-white transition-all">
                  <Share2 size={20} />
                </button>
                {isOwner && (
                  <button 
                    onClick={handleDelete}
                    disabled={isDeleting}
                    className="p-3 hover:bg-red-500/10 rounded-xl text-red-500/40 hover:text-red-500 transition-all disabled:opacity-50"
                  >
                    {isDeleting ? <Loader2 className="animate-spin" size={20} /> : <Trash2 size={20} />}
                  </button>
                )}
              </div>
              <span className="text-[10px] font-mono text-slate-600 uppercase tracking-widest">BEAM_SIGNAL_ID: {moment.id.slice(0, 8)}</span>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

const GiftButton = ({ icon, label, color, onClick, disabled }: any) => (
  <button 
    onClick={onClick}
    disabled={disabled}
    className="flex flex-col items-center gap-3 p-5 rounded-[2rem] bg-white/[0.03] hover:bg-white/10 transition-all group border border-white/5 hover:border-white/20 disabled:opacity-50 disabled:pointer-events-none"
  >
    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white transition-transform group-hover:scale-110 group-hover:rotate-6 ${color} shadow-lg ring-4 ring-black/20`}>
      {icon}
    </div>
    <span className="text-[10px] font-mono font-bold text-slate-400 group-hover:text-white uppercase tracking-widest">{label}</span>
  </button>
);
