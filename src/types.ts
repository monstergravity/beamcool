export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  createdAt: any;
}

export interface Moment {
  id: string;
  userId: string;
  userName: string;
  userPhoto: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  caption: string;
  lat: number;
  lng: number;
  city?: string;
  country?: string;
  createdAt: any;
  visibilityDate?: any;
  giftCount: number;
  lightIntensity: number;
}

export type GiftType = 'aurora' | 'beam' | 'firework';

export interface Gift {
  id: string;
  fromUserId: string;
  fromUserName: string;
  type: GiftType;
  createdAt: any;
}
