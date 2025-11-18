'use client';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { useState, useEffect } from 'react';
import { collection, query, where, orderBy } from 'firebase/firestore';
import type { Goal, Habit, HabitCompletion } from '@/lib/types';
import OverviewClient from '@/components/dashboard/overview-client';
import { Skeleton } from '@/components/ui/skeleton';

export default function DashboardPage() {
  const { user } = useUser();
  const firestore = useFirestore();

  const goalsQuery = useMemoFirebase(() => 
    user ? query(collection(firestore, 'users', user.uid, 'goals'), orderBy('createdAt', 'desc')) : null, 
    [firestore, user]
  );
  const habitsQuery = useMemoFirebase(() => 
    user ? query(collection(firestore, 'users', user.uid, 'habits')) : null, 
    [firestore, user]
  );
  const completionsQuery = useMemoFirebase(() => 
    user ? query(collection(firestore, 'users', user.uid, 'habitCompletions')) : null, 
    [firestore, user]
  );

  const { data: goals, isLoading: goalsLoading } = useCollection<Goal>(goalsQuery);
  const { data: habits, isLoading: habitsLoading } = useCollection<Habit>(habitsQuery);
  const { data: completions, isLoading: completionsLoading } = useCollection<HabitCompletion>(completionsQuery);

  const loading = goalsLoading || habitsLoading || completionsLoading;

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 space-y-8">
        <Skeleton className="h-10 w-1/2" />
        <div className="grid gap-8 md:grid-cols-2">
            <Skeleton className="h-80 rounded-lg" />
            <Skeleton className="h-80 rounded-lg" />
        </div>
        <div>
            <Skeleton className="h-64 rounded-lg" />
        </div>
      </div>
    );
  }

  return <OverviewClient goals={goals || []} habits={habits || []} completions={completions || []} />;
}
