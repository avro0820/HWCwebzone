import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';

export const logActivity = async (userId: string, userEmail: string, action: string, targetId?: string, targetName?: string, details?: string) => {
  try {
    await addDoc(collection(db, 'activity_logs'), {
      userId,
      userEmail,
      action,
      targetId: targetId || null,
      targetName: targetName || null,
      details: details || null,
      timestamp: serverTimestamp(),
    });
  } catch (error) {
    console.error('Failed to log activity:', error);
  }
};
