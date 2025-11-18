'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Book, FileText, Youtube, Newspaper, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import type { UserProfile } from '@/lib/types';
import { doc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';

const resources = {
  'UPSC': {
    books: [
      { title: 'Indian Polity by M. Laxmikanth', link: '#' },
      { title: 'A Brief History of Modern India by Spectrum', link: '#' },
      { title: 'Certificate Physical and Human Geography by G.C. Leong', link: '#' },
    ],
    pyqs: [
      { title: 'UPSC Prelims Last 10 Years Papers', link: '#' },
      { title: 'UPSC Mains GS Paper 1-4 Analysis', link: '#' },
    ],
    youtube: [
      { title: 'Mrunal Patel', channel: 'Mrunal Patel', link: '#' },
      { title: 'Study IQ IAS', channel: 'Study IQ IAS', link: '#' },
    ],
  },
  'IIT-JEE': {
    books: [
      { title: 'Concepts of Physics by H.C. Verma', link: '#' },
      { title: 'Organic Chemistry by Morrison & Boyd', link: '#' },
      { title: 'Mathematics for JEE (Main & Advanced) by Cengage', link: '#' },
    ],
    pyqs: [
        { title: 'JEE Advanced Previous Year Papers (2007-2023)', link: '#' },
        { title: 'JEE Main Chapter-wise Solved Papers', link: '#' },
    ],
    youtube: [
        { title: 'Physics Wallah - Alakh Pandey', channel: 'Physics Wallah', link: '#' },
        { title: 'Vedantu JEE', channel: 'Vedantu JEE', link: '#' },
    ],
  },
  'NEET': {
    books: [
      { title: 'NCERT Biology Class XI & XII', link: '#' },
      { title: 'Objective Biology by Dinesh', link: '#' },
      { title: 'Physical Chemistry by O.P. Tandon', link: '#' },
    ],
    pyqs: [
        { title: 'NEET (AIPMT) Previous Year Papers', link: '#' },
        { title: '35 Years Chapterwise Topicwise Solved Papers', link: '#' },
    ],
    youtube: [
        { title: 'Unacademy NEET', channel: 'Unacademy NEET', link: '#' },
        { title: 'Dr. Anand Mani', channel: 'Dr. Anand Mani', link: '#' },
    ],
  },
};

const currentAffairs = [
    {
        id: 1,
        headline: "Supreme Court debates the extent of judicial review in economic policy decisions.",
        summary: "A five-judge bench is examining the separation of powers concerning fiscal policies, which could have significant implications for future government economic reforms. The arguments revolve around whether the judiciary can intervene in policy-making that affects the economy on a large scale.",
        date: "2024-10-26",
    },
    {
        id: 2,
        headline: "New Developments in Quantum Computing announced by Indian Institute of Science.",
        summary: "Researchers at IISc Bangalore have published a paper on a new, more stable qubit design. This breakthrough could accelerate the development of quantum computers in India, impacting sectors from medicine to defense. It is seen as a major step in the National Quantum Mission.",
        date: "2024-10-25",
    },
     {
        id: 3,
        headline: "RBI holds repo rate steady amidst inflation concerns.",
        summary: "The Monetary Policy Committee (MPC) decided to keep the repo rate unchanged at 6.5% for the fourth consecutive time. The decision aims to control retail inflation while supporting economic growth. The governor highlighted global geopolitical tensions as a key risk factor.",
        date: "2024-10-24",
    },
]

const ResourceSection = ({ title, icon: Icon, items }: { title: string; icon: React.ElementType; items: { title: string; link: string; [key: string]: any }[] }) => (
  <AccordionItem value={title}>
    <AccordionTrigger>
      <div className="flex items-center gap-3">
        <Icon className="h-5 w-5" />
        <span className="font-semibold">{title}</span>
      </div>
    </AccordionTrigger>
    <AccordionContent>
      <div className="space-y-3 pl-8">
        {items.map((item, index) => (
          <Link key={index} href={item.link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-sm text-muted-foreground hover:text-primary transition-colors group">
            <span className="h-1.5 w-1.5 rounded-full bg-foreground group-hover:bg-primary transition-colors" />
            {item.title}
            {item.channel && <span className="text-xs text-muted-foreground/80">({item.channel})</span>}
          </Link>
        ))}
      </div>
    </AccordionContent>
  </AccordionItem>
);

export default function ResourcesPage() {
  const { user } = useUser();
  const firestore = useFirestore();

  const userProfileRef = useMemoFirebase(() => 
    user ? doc(firestore, 'users', user.uid) : null,
    [firestore, user]
  );
  
  const { data: userProfile, isLoading } = useDoc<UserProfile>(userProfileRef);

  const examKey = userProfile?.course;
  const examResources = examKey ? resources[examKey] : null;

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-8">
        <h1 className="font-headline text-3xl font-bold tracking-tight">Resources & Current Affairs</h1>
        <p className="text-muted-foreground">Your centralized hub for essential study materials and daily news.</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Newspaper />
                        Daily News Summaries for Aspirants
                    </CardTitle>
                    <CardDescription>
                        AI-powered daily briefs from relevant sources to keep you exam-ready.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                   {currentAffairs.map(item => (
                     <div key={item.id} className="p-4 border-2 border-dashed rounded-none">
                        <h3 className="font-semibold text-lg">{item.headline}</h3>
                        <p className="text-sm text-muted-foreground mt-1 mb-2">{format(new Date(item.date), 'MMMM d, yyyy')}</p>
                        <p className="text-sm">{item.summary}</p>
                     </div>
                   ))}
                </CardContent>
            </Card>
        </div>

        <div className="lg:col-span-1">
            <Card>
                 <CardHeader>
                    <CardTitle>Your Personalized Library</CardTitle>
                    <CardDescription>Curated list for {isLoading ? '...' : examKey}</CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="space-y-4 pt-4">
                           <Skeleton className="h-10 w-full" />
                           <Skeleton className="h-10 w-full" />
                           <Skeleton className="h-10 w-full" />
                        </div>
                    ) : examResources ? (
                        <Accordion type="multiple" className="w-full" defaultValue={['NCERT & Books', 'PYQs', 'YouTube Channels']}>
                            <ResourceSection title="NCERT & Books" icon={Book} items={examResources.books} />
                            <ResourceSection title="PYQs" icon={FileText} items={examResources.pyqs} />
                            <ResourceSection title="YouTube Channels" icon={Youtube} items={examResources.youtube} />
                        </Accordion>
                    ) : (
                        <div className="text-center py-10">
                            <Loader2 className="mx-auto h-12 w-12 text-muted-foreground animate-spin" />
                            <p className="mt-4 text-sm text-muted-foreground">Loading your resources...</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
      </div>
    </div>
  );
}
