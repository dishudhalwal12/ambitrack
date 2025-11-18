
'use client';

import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import type { UserProfile } from '@/lib/types';
import { doc } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Award, Sunrise, Timer, BrainCircuit, BookOpen, Angry, Moon, Coffee } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { formatDistanceToNow } from 'date-fns';

const allBadges = [
  {
    id: 'brahma_muhurta',
    icon: Sunrise,
    title: 'Brahma Muhurta',
    description: 'Master the morning. Started a focus session between 4-5 AM for 7 days in a row.',
  },
  {
    id: 'tapasya',
    icon: Timer,
    title: 'Tapasya',
    description: 'Deep, unbroken focus. Completed a 4-hour study session without a single pause.',
  },
  {
    id: 'ziddi',
    icon: Angry,
    title: 'Ziddi',
    description: 'The comeback kid. Hit 100% of goals for 4 straight days after a 3-day slump.',
  },
  {
    id: 'the_sniper',
    icon: BrainCircuit,
    title: 'The Sniper',
    description: 'One shot, one kill. Achieved 90%+ accuracy in a mock test entry.',
  },
  {
    id: 'syllabus_eater',
    icon: BookOpen,
    title: 'Syllabus Eater',
    description: 'Devoured knowledge. Marked a major unit of your syllabus as 100% complete.',
  },
  {
    id: 'no_sunday',
    icon: Award,
    title: 'No Sunday',
    description: 'The grind never stops. Studied for 8+ hours on a Sunday.',
  },
  {
    id: 'night_owl',
    icon: Moon,
    title: 'Night Owl',
    description: 'Burned the midnight oil. Completed a study session between 12 AM and 3 AM.',
  },
  {
    id: 'krishnas_scholar',
    icon: Coffee,
    title: "Krishna's Scholar",
    description: 'The pinnacle of consistency. Maintained a 30-day study streak to earn a real-world reward.',
  },
];

const BadgeCard = ({ badge, earnedInfo }: { badge: typeof allBadges[0]; earnedInfo?: { earned: boolean; earnedAt?: any } }) => {
  const isEarned = earnedInfo?.earned ?? false;

  return (
    <Card className={cn(
      "text-center transition-all",
      isEarned ? "border-primary shadow-[8px_8px_0px_0px_hsl(var(--primary))]" : "grayscale opacity-60"
    )}>
      <CardHeader className="items-center">
        <div className={cn("flex items-center justify-center h-16 w-16 rounded-none mb-4", isEarned ? 'bg-primary/10 text-primary' : 'bg-muted')}>
          <badge.icon className="h-8 w-8" />
        </div>
        <CardTitle>{badge.title}</CardTitle>
      </CardHeader>
      <CardContent>
        <CardDescription>{badge.description}</CardDescription>
        {isEarned && earnedInfo?.earnedAt && (
          <p className="text-xs text-muted-foreground mt-4">
            Earned {formatDistanceToNow(earnedInfo.earnedAt.toDate(), { addSuffix: true })}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

export default function BadgesPage() {
  const { user } = useUser();
  const firestore = useFirestore();

  const userProfileRef = useMemoFirebase(() =>
    user ? doc(firestore, 'users', user.uid) : null,
    [firestore, user]
  );
  const { data: userProfile, isLoading } = useDoc<UserProfile>(userProfileRef);

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-8">
        <h1 className="font-headline text-3xl font-bold tracking-tight">Medals of Honor</h1>
        <p className="text-muted-foreground">These aren't trophies. They are proof of your dedication and hard work.</p>
      </div>

      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-64" />)}
        </div>
      ) : (
        <TooltipProvider>
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {allBadges.map(badge => (
                <Tooltip key={badge.id}>
                    <TooltipTrigger className="text-left">
                        <BadgeCard 
                            badge={badge} 
                            earnedInfo={userProfile?.badges?.[badge.id as keyof UserProfile['badges']]}
                        />
                    </TooltipTrigger>
                    {userProfile?.badges?.[badge.id as keyof UserProfile['badges']]?.earned && (
                         <TooltipContent>
                            <p>Keep up the great work!</p>
                        </TooltipContent>
                    )}
                </Tooltip>
            ))}
            </div>
        </TooltipProvider>
      )}
    </div>
  );
}
