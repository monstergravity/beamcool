import React, { useEffect, useRef, useState } from 'react';
import Globe, { GlobeMethods } from 'react-globe.gl';
import * as THREE from 'three';
import { Moment } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface GlobeLayerProps {
  moments: Moment[];
  onMomentClick: (moment: Moment) => void;
  centerPos?: { lat: number, lng: number };
  isRotating: boolean;
}

export const GlobeLayer: React.FC<GlobeLayerProps> = React.memo(({ moments, onMomentClick, centerPos, isRotating }) => {
  const globeEl = useRef<GlobeMethods | undefined>(undefined);
  const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });
  const [arcs, setArcs] = useState<any[]>([]);

  // Memoize points to avoid recalculating complex DOM shapes every render
  const points = React.useMemo(() => moments.map(m => ({
    ...m,
    size: 0.1 + (m.giftCount * 0.05),
    color: m.giftCount > 10 ? '#ffd700' : '#4dabf7'
  })), [moments]);

  const handleMomentClick = (moment: Moment) => {
    onMomentClick(moment);
    
    const startLat = (Math.random() - 0.5) * 180;
    const startLng = (Math.random() - 0.5) * 360;
    const id = Math.random().toString(36).substr(2, 9);
    
    const newArc = {
      id,
      startLat,
      startLng,
      endLat: moment.lat,
      endLng: moment.lng,
      color: ['#fff', '#22d3ee', '#818cf8', 'transparent'],
      dashGap: 0.5,
      dashLength: 0.2,
      dashAnimateTime: 1200
    };
    
    setArcs(prev => [...prev, newArc]);
    setTimeout(() => {
      setArcs(prev => prev.filter(arc => arc.id !== id));
    }, 1500);
  };

  useEffect(() => {
    const handleResize = () => setDimensions({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (globeEl.current) {
      const globe = globeEl.current;
      const scene = globe.scene();
      
      // Configure solar lighting
      // Find existing lights to adjust contrast
      scene.children.forEach(child => {
        if (child instanceof THREE.AmbientLight) {
          child.intensity = 0.3; // Low ambient for deep space feel
        }
      });

      // Add "Sun" light
      const sunLight = new THREE.DirectionalLight(0xffffff, 3);
      sunLight.position.set(2, 1, 2);
      sunLight.name = 'sunlight';
      
      const oldSun = scene.getObjectByName('sunlight');
      if (oldSun) scene.remove(oldSun);
      scene.add(sunLight);

      globe.controls().autoRotate = isRotating;
      // real-time speed calculation: (2.0 speed * 30s) / 86400s = 0.00069
      globe.controls().autoRotateSpeed = 0.0007; 
      globe.controls().enableDamping = true;
      globe.controls().dampingFactor = 0.01;
      globe.pointOfView({ altitude: 2 });
    }
  }, [isRotating]);

  useEffect(() => {
    if (globeEl.current && centerPos) {
      globeEl.current.pointOfView({ ...centerPos, altitude: 1.8 }, 2000);
    }
  }, [centerPos]);

  // Memoize rings
  const rings = React.useMemo(() => moments.filter(m => m.giftCount > 0).map(m => ({
    lat: m.lat,
    lng: m.lng,
    maxR: Math.min(m.giftCount * 2, 20),
    propagationSpeed: 1,
    repeatPeriod: 1000
  })), [moments]);

  return (
    <div className="fixed inset-0 bg-[#05070A]">
      <Globe
        ref={globeEl}
        width={dimensions.width}
        height={dimensions.height}
        globeImageUrl="https://unpkg.com/three-globe/example/img/earth-night.jpg"
        bumpImageUrl="https://unpkg.com/three-globe/example/img/earth-topology.png"
        backgroundImageUrl="https://unpkg.com/three-globe/example/img/night-sky.png"
        
        atmosphereColor="#fff8e1"
        atmosphereAltitude={0.2}

        arcsData={arcs}
        arcColor="color"
        arcDashLength="dashLength"
        arcDashGap="dashGap"
        arcDashAnimateTime="dashAnimateTime"
        arcStroke={0.5}
        arcCircularResolution={64}

        htmlElementsData={points}
        htmlMargin={0}
        htmlElement={(d: any) => {
          const el = document.createElement('div');
          el.style.pointerEvents = 'auto';
          const isHighlyGifted = d.giftCount > 5;
          const rotation = (Math.random() * 20 - 10).toFixed(0);
          
          el.innerHTML = `
            <div class="group cursor-pointer transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
              <!-- Geometric Photo Firefly -->
              <div class="relative w-12 h-12 rounded-lg border-2 ${isHighlyGifted ? 'border-purple-400 shadow-[0_0_15px_rgba(192,132,252,0.5)]' : 'border-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.5)]'} overflow-hidden transition-all duration-500 group-hover:scale-150 group-hover:-translate-y-4 group-hover:z-50 bg-black" style="transform: rotate(${rotation}deg)">
                ${d.mediaType === 'video' ? 
                  `<video src="${d.mediaUrl}" class="w-full h-full object-cover" muted autoplay loop playsinline></video>` : 
                  `<img src="${d.mediaUrl || d.imageUrl}" class="w-full h-full object-cover" />`
                }
              </div>
              
              <!-- Label -->
              <div class="mt-4 px-3 py-1 bg-black/90 backdrop-blur-md rounded-lg border border-white/10 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0 shadow-2xl">
                <div class="flex flex-col items-center">
                  <span class="text-white text-[10px] font-bold tracking-tight">${d.userName}</span>
                  <div class="flex items-center gap-1.5 mt-0.5 opacity-60">
                    <div class="w-1 h-1 bg-cyan-400 rounded-full"></div>
                    <span class="text-cyan-400 text-[8px] font-mono whitespace-nowrap lowercase tracking-widest">${d.city || 'earth_coords'}</span>
                  </div>
                </div>
              </div>
            </div>
          `;
          el.onclick = (e) => {
            e.stopPropagation();
            handleMomentClick(d as Moment);
          };
          return el;
        }}
      />
    </div>
  );
});
