export interface Platform {
  id: string;
  name: string;
  logoUrl: string;
  officialLink: string;
  sector?: string;
  executionProtocol?: string[];
  createdAt: any;
}

export interface Template {
  id: string;
  platformId: string;
  category: string;
  text: string;
  instructions?: string;
  videoUrl?: string;
  fileUrl?: string;
  createdAt: any;
}

export interface UserProfile {
  id: string;
  uid: string;
  email: string;
  displayName?: string;
  role: 'admin' | 'moderator' | 'user';
  status: 'pending' | 'approved';
  approvedPlatforms?: string[];
  isSuspended?: boolean;
  suspendedUntil?: any;
  systemMessage?: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  userEmail: string;
  action: string;
  targetId?: string;
  targetName?: string;
  details?: string;
  timestamp: any;
  location?: string;
  ip?: string;
}

export interface UpdateLog {
  id: string;
  type: 'platform' | 'template';
  action: 'create' | 'update' | 'delete';
  targetName: string;
  platformId?: string;
  adminEmail: string;
  timestamp: any;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderEmail: string;
  text?: string;
  imageUrl?: string;
  timestamp: any;
  isAdmin: boolean;
}
