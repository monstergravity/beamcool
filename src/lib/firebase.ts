import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { initializeFirestore, doc, getDocFromServer, collection, writeBatch, serverTimestamp } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
}, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const seedMassMoments = async (center: { lat: number, lng: number }, count: number = 200) => {
  if (!auth.currentUser) return;
  const batch = writeBatch(db);
  const clusterId = `pulse_${Date.now()}`;
  
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.random() * 5; // 5 degree radius spread
    const lat = Math.max(-90, Math.min(90, center.lat + (Math.random() - 0.5) * 10));
    const lng = Math.max(-180, Math.min(180, center.lng + (Math.random() - 0.5) * 10));
    
    const momentRef = doc(collection(db, 'moments'));
    
    batch.set(momentRef, {
      userId: auth.currentUser.uid,
      userName: `Drone_${i}`,
      userPhoto: null,
      mediaUrl: `https://picsum.photos/seed/${i}_${clusterId}/600/400`,
      mediaType: 'image',
      caption: `Autonomous Cluster Synchronization_${clusterId}`,
      lat,
      lng,
      createdAt: serverTimestamp(),
      giftCount: 0,
      lightIntensity: 1.5
    });
  }
  
  await batch.commit();
};

export const loginWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error("Login failed:", error);
    throw error;
  }
};

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && (error.message.includes('the client is offline') || error.message.includes('permission-denied'))) {
      // permission-denied is expected if 'test/connection' doesn't exist and rules are tight,
      // but 'offline' means config/network issue.
      console.warn("Firebase connection test:", error.message);
    }
  }
}

testConnection();
