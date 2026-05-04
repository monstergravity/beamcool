/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useCollection } from 'react-firebase-hooks/firestore';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { db, auth } from './lib/firebase';
import { GlobeLayer } from './components/GlobeLayer';
import { AuthButton } from './components/AuthButton';
import { UploadModal } from './components/UploadModal';
import { MomentDetail } from './components/MomentDetail';
import { GalleryModal } from './components/GalleryModal';
import { Moment } from './types';
import { Plus, Compass, Globe as GlobeIcon, Zap, Database, Play, Pause } from 'lucide-react';
import { triggerFireworks, triggerBigBurst } from './lib/effects';

const Atmosphere = () => (
  <div className="atmosphere-root">
    <div className="atmosphere-blob w-[500px] h-[500px] bg-cyan-500/20 top-[-10%] left-[-10%] animate-float-slow" />
    <div className="atmosphere-blob w-[600px] h-[600px] bg-purple-500/10 bottom-[-20%] right-[-10%] animate-float-slow" style={{ animationDelay: '-10s' }} />
    <div className="atmosphere-blob w-[400px] h-[400px] bg-blue-500/10 top-[20%] right-[10%] animate-float-slow" style={{ animationDelay: '-15s' }} />
  </div>
);

export default function App() {
  const [moments, setMoments] = useState<Moment[]>([]);
  const [selectedMoment, setSelectedMoment] = useState<Moment | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [userPos, setUserPos] = useState<{ lat: number, lng: number } | undefined>(undefined);
  const [centerPos, setCenterPos] = useState<{ lat: number, lng: number } | undefined>(undefined);
  const [isRotating, setIsRotating] = useState(true);

  // Fetch moments from Firestore
  const momentsQuery = query(collection(db, 'moments'), orderBy('createdAt', 'desc'), limit(100));
  const [snapshot, loading] = useCollection(momentsQuery);

  useEffect(() => {
    if (snapshot) {
      const allMoments = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Moment[];
      setMoments(allMoments);
    }
  }, [snapshot]);

  // Handle Geolocation
  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const location = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setUserPos(location);
          setCenterPos(location);
        },
        (err) => console.warn("Geolocation failed", err)
      );
    }
  }, []);

  const seedData = async () => {
    if (!auth.currentUser) {
      alert("Please authenticate to synchronize global signals.");
      return;
    }
    const { collection, addDoc, serverTimestamp } = await import('firebase/firestore');
    const { handleFirestoreError, OperationType } = await import('./lib/utils');
    const MOCK_MOMENTS = [
      { userName: "Yuki", city: "Tokyo", lat: 35.6762, lng: 139.6503, mediaUrl: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=400&q=80", mediaType: 'image' as const, caption: "Midnight neon vibes in Shibuya. 🏮", giftCount: 42 },
      { userName: "Mateo", city: "Barcelona", lat: 41.3851, lng: 2.1734, mediaUrl: "https://images.unsplash.com/photo-1583422409516-2895a77efded?w=400&q=80", mediaType: 'image' as const, caption: "Gaudi's masterpiece.", giftCount: 15 },
      { userName: "Amara", city: "Nairobi", lat: -1.2921, lng: 36.8219, mediaUrl: "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?w=400&q=80", mediaType: 'image' as const, caption: "Savannah sunrise.", giftCount: 89 },
      { userName: "Chloe", city: "Paris", lat: 48.8566, lng: 2.3522, mediaUrl: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=400&q=80", mediaType: 'image' as const, caption: "City of lights. 🥐", giftCount: 156 },
      { userName: "Liam", city: "Sydney", lat: -33.8688, lng: 151.2093, mediaUrl: "https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?w=400&q=80", mediaType: 'image' as const, caption: "Opera House vibes.", giftCount: 203 },
      { userName: "Zhang Wei", city: "Shanghai", lat: 31.2304, lng: 121.4737, mediaUrl: "https://images.unsplash.com/photo-1474181487882-5abf3f0ba6c2?w=400&q=80", mediaType: 'image' as const, caption: "The Bund. ✨", giftCount: 512 },
      { userName: "Pacific Wave", city: "Ocean", lat: 0, lng: -160, mediaUrl: "https://assets.mixkit.co/videos/preview/mixkit-meandering-river-on-a-green-landscape-4654-large.mp4", mediaType: 'video' as const, caption: "Just raw nature beauty.", giftCount: 10 }
    ];
    try {
      for (const m of MOCK_MOMENTS) {
        await addDoc(collection(db, 'moments'), {
          ...m,
          userId: "mock_user_" + Math.random().toString(36).substr(2, 5),
          userPhoto: `https://i.pravatar.cc/150?u=${m.userName}`,
          createdAt: serverTimestamp(),
          lightIntensity: 1
        });
      }
      alert("GLOBAL_SYNC_COMPLETE: All signals synchronized.");
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'moments');
    }
  };

  return (
    <div className="relative w-full h-screen overflow-hidden font-sans">
      <Atmosphere />
      
      {/* Navigation Rail */}
      <nav className="fixed top-0 left-0 right-0 z-40 px-6 py-6 flex justify-between items-center pointer-events-none">
        <div className="flex items-center gap-4 pointer-events-auto">
          <div className="w-10 h-10 bg-white flex items-center justify-center rounded-xl rotate-12 shadow-2xl">
            <Zap size={20} className="text-black fill-black" />
          </div>
          <div>
            <h1 className="text-white font-bold text-xl tracking-tighter leading-none">BEAM</h1>
            <p className="text-[10px] text-cyan-400 font-mono tracking-widest uppercase opacity-70">Global_Pulse</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3 pointer-events-auto">
          <AuthButton />
        </div>
      </nav>

      {/* Main Connection Interface */}
      <main className="w-full h-full relative z-10">
        <GlobeLayer 
          moments={moments} 
          onMomentClick={setSelectedMoment}
          centerPos={centerPos}
          isRotating={isRotating}
        />
      </main>

      {/* Interface Overlays */}
      <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center gap-6 w-full max-w-md px-6">
        <div className="glass-dark rounded-3xl p-2 flex gap-2 w-full shadow-2xl pointer-events-auto">
          <button 
            onClick={() => setIsRotating(!isRotating)}
            className={`px-4 rounded-2xl transition-all flex items-center justify-center ${isRotating ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-white text-black hover:bg-white/80'}`}
            title={isRotating ? "Stop Rotation" : "Start Rotation"}
          >
            {isRotating ? <Pause size={16} /> : <Play size={16} />}
          </button>

          <button 
            onClick={() => setIsUploadOpen(true)}
            className="flex-1 py-4 bg-white text-black rounded-2xl text-xs font-bold uppercase tracking-widest hover:scale-[0.98] transition-all flex items-center justify-center gap-2"
          >
            <Plus size={16} />
            Post Beam
          </button>
          <button 
            onClick={() => setIsGalleryOpen(true)}
            className="px-6 py-4 bg-white/5 text-white rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-white/10 transition-all flex-1"
          >
            Archive
          </button>
        </div>

        <div className="flex items-center gap-8 text-[10px] font-mono text-white/40 uppercase tracking-[0.3em]">
          <div className="flex items-center gap-2">
            <GlobeIcon size={12} className="text-cyan-400" />
            <span>Active_Beams: {moments.length}</span>
          </div>
          <div className="flex items-center gap-2">
            <Zap size={12} className="text-purple-400" />
            <span>Sys_Stable</span>
          </div>
        </div>
      </div>

      {/* Panels */}
      <MomentDetail 
        moment={selectedMoment} 
        onClose={() => setSelectedMoment(null)} 
        onLocate={(m) => {
          setCenterPos({ lat: m.lat, lng: m.lng });
        }}
      />
      
      <GalleryModal
        isOpen={isGalleryOpen}
        onClose={() => setIsGalleryOpen(false)}
        moments={moments}
        onSelectMoment={(m) => {
          setSelectedMoment(m);
          setCenterPos({ lat: m.lat, lng: m.lng });
          setIsGalleryOpen(false);
        }}
        onLocateMoment={(m) => {
          setCenterPos({ lat: m.lat, lng: m.lng });
          setIsGalleryOpen(false);
          // Optional: also select it to show details
          setSelectedMoment(m);
        }}
      />
      
      <UploadModal 
        isOpen={isUploadOpen} 
        onClose={() => setIsUploadOpen(false)}
        onSuccess={() => {
          triggerFireworks();
          triggerBigBurst();
        }}
        userPos={userPos}
      />

      {loading && (
        <div className="fixed inset-0 z-[100] bg-black flex items-center justify-center">
          <div className="flex flex-col items-center gap-6">
            <div className="relative w-16 h-16">
              <div className="absolute inset-0 border-2 border-white/10 rounded-full" />
              <div className="absolute inset-0 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin shadow-[0_0_20px_rgba(34,211,238,0.5)]" />
            </div>
            <p className="text-white font-mono text-xs font-bold uppercase tracking-[0.4em] animate-pulse">Initializing_Earth</p>
          </div>
        </div>
      )}
    </div>
  );
}
