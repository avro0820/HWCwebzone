import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { UserProfile } from '../types';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isModerator: boolean;
  isApproved: boolean;
  isSuspended: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  isAdmin: false,
  isModerator: false,
  isApproved: false,
  isSuspended: false,
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUser(user);
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProfile({ id: docSnap.id, uid: user.uid, ...docSnap.data() } as UserProfile);
        } else {
          // Create a pending profile for new users
          const newProfileData: any = {
            email: user.email || '',
            displayName: user.displayName || '',
            role: user.email === 'blushyavro@gmail.com' ? 'admin' : 'user',
            status: user.email === 'blushyavro@gmail.com' ? 'approved' : 'pending',
            approvedPlatforms: [],
            isSuspended: false,
            createdAt: new Date()
          };
          await setDoc(docRef, newProfileData);
          setProfile({ id: user.uid, uid: user.uid, ...newProfileData } as UserProfile);
        }
      } else {
        setUser(null);
        setProfile(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const isAdmin = profile?.role === 'admin' || user?.email === 'blushyavro@gmail.com';
  const isModerator = profile?.role === 'moderator' || isAdmin;
  const isApproved = profile?.status === 'approved' || isAdmin;
  const isSuspended = profile?.isSuspended || false;

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAdmin, isModerator, isApproved, isSuspended }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
