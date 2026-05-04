import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, MapPin, Loader2, Link2, Type, Upload, Image as ImageIcon } from 'lucide-react';
import { auth, db } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/utils';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  userPos?: { lat: number, lng: number };
}

export const UploadModal: React.FC<UploadModalProps> = ({ isOpen, onClose, onSuccess, userPos }) => {
  const [mediaUrl, setMediaUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'compressing' | 'uploading' | 'error'>('idle');
  const [uploadType, setUploadType] = useState<'file' | 'url'>('file');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1200;
          const MAX_HEIGHT = 1200;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          
          const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
          resolve(dataUrl);
        };
        img.onerror = reject;
      };
      reader.onerror = reject;
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        setStatus('compressing');
        const compressed = await compressImage(file);
        setMediaUrl(compressed);
        setStatus('idle');
      } catch (err) {
        console.error('Compression failed:', err);
        setStatus('error');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !mediaUrl) return;

    setLoading(true);
    setStatus('uploading');
    try {
      const lat = userPos?.lat || (Math.random() * 180 - 90);
      const lng = userPos?.lng || (Math.random() * 360 - 180);

      await addDoc(collection(db, 'moments'), {
        userId: auth.currentUser.uid,
        userName: auth.currentUser.displayName || 'Anonymous Explorer',
        userPhoto: auth.currentUser.photoURL || null,
        mediaUrl,
        mediaType: 'image',
        caption,
        lat,
        lng,
        createdAt: serverTimestamp(),
        giftCount: 0,
        lightIntensity: 1
      });
      onSuccess?.();
      onClose();
      resetForm();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'moments');
      setStatus('error');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setMediaUrl('');
    setCaption('');
    setUploadType('file');
    setStatus('idle');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-2xl"
          />
          <motion.div 
            initial={{ scale: 0.95, opacity: 0, y: 30 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 30 }}
            className="relative w-full max-w-lg glass-dark rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col border border-white/10"
          >
            <div className="p-8 border-b border-white/5 flex items-center justify-between">
              <div>
                <h3 className="text-white font-bold text-xl tracking-tight">Post_Beam</h3>
                <p className="text-[10px] text-cyan-400 font-mono uppercase tracking-widest mt-1 opacity-60">Global_Sync enabled</p>
              </div>
              <button 
                onClick={onClose} 
                className="p-3 bg-white/5 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition-all group"
              >
                <X size={20} className="group-hover:rotate-90 transition-transform duration-300" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-8 space-y-8">
              {/* Media Method Switcher */}
              <div className="flex p-1.5 bg-black/50 border border-white/5 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setUploadType('file')}
                  className={`flex-1 py-3 text-[10px] font-mono font-bold uppercase tracking-widest rounded-xl transition-all ${uploadType === 'file' ? 'bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.2)]' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  Local_Photo
                </button>
                <button
                  type="button"
                  onClick={() => setUploadType('url')}
                  className={`flex-1 py-3 text-[10px] font-mono font-bold uppercase tracking-widest rounded-xl transition-all ${uploadType === 'url' ? 'bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.2)]' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  Image_URL
                </button>
              </div>

              <div className="space-y-6">
                {uploadType === 'file' ? (
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="relative aspect-video rounded-[1.25rem] border-2 border-dashed border-white/10 bg-white/[0.02] hover:bg-white/[0.05] transition-all cursor-pointer group overflow-hidden flex flex-col items-center justify-center gap-4"
                  >
                    {mediaUrl ? (
                      <>
                        <img src={mediaUrl} alt="Preview" className="absolute inset-0 w-full h-full object-cover opacity-60" />
                        <div className="relative z-10 bg-black/60 px-4 py-2 rounded-full text-white text-[10px] font-mono font-bold uppercase tracking-widest backdrop-blur-md">
                          Click to Change
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="p-4 rounded-2xl bg-white/5 text-cyan-400 group-hover:scale-110 transition-transform duration-300">
                          <Upload size={24} />
                        </div>
                        <div className="text-center">
                          <span className="block text-[10px] text-white font-mono font-bold uppercase tracking-[0.2em]">Select_Photo</span>
                          <span className="block text-[8px] text-slate-500 font-mono mt-1">PNG, JPG, WEBP (MAX 5MB)</span>
                        </div>
                      </>
                    )}
                    <input 
                      type="file" 
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept="image/*"
                      className="hidden"
                    />
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-slate-400 text-[10px] font-mono font-bold uppercase tracking-[0.2em] ml-1">
                      <Link2 size={12} className="text-cyan-400" />
                      <span>Media_Endpoint</span>
                    </div>
                    <input 
                      type="url" 
                      value={mediaUrl}
                      onChange={(e) => setMediaUrl(e.target.value)}
                      placeholder="https://images.unsplash.com/..."
                      required={uploadType === 'url'}
                      className="w-full bg-white/[0.03] border border-white/5 rounded-[1.25rem] px-6 py-5 text-white font-mono text-xs placeholder:text-slate-700 focus:outline-none focus:border-cyan-400/50 focus:bg-white/[0.08] transition-all"
                    />
                  </div>
                )}

                {/* Caption Input */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-slate-400 text-[10px] font-mono font-bold uppercase tracking-[0.2em] ml-1">
                    <Type size={12} className="text-purple-400" />
                    <span>Say some vibes</span>
                  </div>
                  <textarea 
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="WAVEFORM DESCRIPTION..."
                    rows={3}
                    className="w-full bg-white/[0.03] border border-white/5 rounded-[1.25rem] px-6 py-5 text-white font-mono text-xs placeholder:text-slate-700 focus:outline-none focus:border-cyan-400/50 focus:bg-white/[0.08] transition-all resize-none"
                  />
                </div>
              </div>

              {/* Status & Submit */}
              <div className="space-y-6 pt-2">
                <div className="flex items-center justify-between px-2">
                  <div className="flex items-center gap-2 text-cyan-400/60 font-mono text-[10px] uppercase tracking-widest">
                    <MapPin size={14} />
                    <span>
                      {userPos ? `${userPos.lat.toFixed(4)} N , ${userPos.lng.toFixed(4)} E` : 'EXTRAPOLATING LOC...'}
                    </span>
                  </div>
                  <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_#22c55e]" />
                </div>

                <button 
                  type="submit"
                  disabled={loading || !mediaUrl || status === 'compressing'}
                  className="w-full py-5 bg-white hover:bg-cyan-400 text-black font-bold rounded-2xl text-[10px] uppercase tracking-[0.3em] transition-all disabled:opacity-20 disabled:cursor-not-allowed hover:scale-[0.99] active:scale-95 shadow-xl group"
                >
                  {loading || status === 'compressing' ? (
                    <div className="flex items-center justify-center gap-3">
                      <Loader2 className="animate-spin" size={16} />
                      <span>{status === 'compressing' ? 'Optimizing_Signal...' : 'Synchronizing...'}</span>
                    </div>
                  ) : (
                    'Initiate_Broadcast'
                  )}
                </button>
                {status === 'error' && (
                  <p className="text-center text-[8px] font-mono text-red-500 uppercase tracking-widest mt-2 animate-pulse">
                    Broadcast_Failure: Check signal strength or file size
                  </p>
                )}
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
