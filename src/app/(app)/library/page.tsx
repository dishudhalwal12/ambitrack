
'use client';

import { useEffect, useState } from 'react';
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase, useDatabase } from '@/firebase';
import { collection, doc, serverTimestamp, setDoc, deleteDoc } from 'firebase/firestore';
import { ref, onValue, set, onDisconnect as onRTDBDisconnect } from 'firebase/database';
import type { UserProfile, VirtualLibraryUser } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { Wifi, WifiOff } from 'lucide-react';

export default function LibraryPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const database = useDatabase(); 
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  // Fetch current user's profile to get their course
  const userProfileRef = useMemoFirebase(() => 
    user ? doc(firestore, 'users', user.uid) : null
  , [firestore, user]);
  const { data: userProfile } = useDoc<UserProfile>(userProfileRef);

  // Fetch all users in the library from Firestore
  const libraryCollectionRef = useMemoFirebase(() => collection(firestore, 'virtualLibrary'), [firestore]);
  const { data: libraryUsers, isLoading: libraryLoading } = useCollection<VirtualLibraryUser>(libraryCollectionRef);

  // Real-time presence management using Realtime Database
  useEffect(() => {
    if (!user || !userProfile || !firestore || !database) return;

    const userStatusInFirestoreRef = doc(firestore, 'virtualLibrary', user.uid);
    const userStatusInRtdbRef = ref(database, `/status/${user.uid}`);

    // Firestore status update function
    const updateFirestoreStatus = (status: 'focusing' | 'away') => {
      if(userProfile?.course) {
        setDoc(userStatusInFirestoreRef, {
          name: user.displayName,
          course: userProfile.course,
          status: status,
        }, { merge: true });
      }
    };

    const isOfflineForRTDB = {
        state: 'offline',
        last_changed: serverTimestamp(),
    };
    
    const isOnlineForRTDB = {
        state: 'online',
        last_changed: serverTimestamp(),
    };

    onValue(ref(database, '.info/connected'), (snapshot) => {
        if (snapshot.val() === false) {
            deleteDoc(userStatusInFirestoreRef);
            return;
        }

        onRTDBDisconnect(userStatusInRtdbRef).set(isOfflineForRTDB).then(() => {
            set(userStatusInRtdbRef, isOnlineForRTDB);
            updateFirestoreStatus('focusing');
        });
    });

    // Handle page visibility changes
    const handleVisibilityChange = () => {
      if (!user) return;
      if (document.visibilityState === 'hidden') {
        updateFirestoreStatus('away');
      } else {
        updateFirestoreStatus('focusing');
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Set user as 'focusing' when they enter
    updateFirestoreStatus('focusing');

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (user) {
          // Clean up on component unmount
          deleteDoc(userStatusInFirestoreRef);
          set(userStatusInRtdbRef, isOfflineForRTDB);
      }
    };
  }, [user, userProfile, firestore, database]);

  const focusingCount = libraryUsers?.filter(u => u.status === 'focusing').length ?? 0;

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="font-headline text-3xl font-bold tracking-tight">Virtual Library</h1>
          <p className="text-muted-foreground">Silence & Solidarity. Study with fellow aspirants in real-time.</p>
        </div>
        <Card className="p-3 shadow-none border-dashed bg-card/50">
            <div className="flex items-center gap-3">
                <div className={cn("w-3 h-3 rounded-full animate-pulse", isOnline ? 'bg-green-500' : 'bg-red-500')} />
                <p className="text-sm font-semibold">{isOnline ? 'Connected' : 'Offline'}</p>
                {isOnline ? <Wifi className="h-4 w-4 text-muted-foreground" /> : <WifiOff className="h-4 w-4 text-muted-foreground" />}
            </div>
        </Card>
      </div>

       <Card>
        <CardHeader>
          <CardTitle>The Study Hall</CardTitle>
          <CardDescription>
            {libraryLoading ? (
              <Skeleton className="h-5 w-48" />
            ) : (
              <span className="font-bold text-primary">{focusingCount}</span>
            )}
            {' '}aspirants are focusing right now.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {libraryLoading ? (
             <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {[...Array(10)].map((_, i) => <Skeleton key={i} className="h-28" />)}
            </div>
          ) : libraryUsers && libraryUsers.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {libraryUsers.sort((a, b) => a.name.localeCompare(b.name)).map(libUser => (
                <div key={libUser.id} className={cn(
                    "flex flex-col items-center justify-center gap-2 p-4 rounded-none border-2 border-foreground text-center transition-colors",
                    libUser.status === 'focusing' ? 'bg-card' : 'bg-muted'
                )}>
                  <Avatar className="h-12 w-12 rounded-none">
                    <AvatarFallback className={cn("rounded-none", libUser.status === 'away' && 'opacity-50')}>
                      {libUser.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="w-full">
                    <p className={cn(
                        "font-semibold text-sm truncate",
                        libUser.status === 'away' && 'text-muted-foreground'
                    )}>
                        {libUser.name}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">{libUser.course}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 border-2 border-dashed rounded-none">
                <h3 className="text-lg font-medium">The hall is quiet</h3>
                <p className="mt-1 text-sm text-muted-foreground">You're the first one here. Your focus will inspire others to join.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
