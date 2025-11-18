'use client';

import { AuthForm } from '@/components/auth/auth-form';
import { useUser } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Image from 'next/image';
import { placeholderImages } from '@/lib/placeholder-images.json';
import { Target } from 'lucide-react';

export default function AuthenticationPage() {
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isUserLoading && user) {
      router.push('/dashboard');
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <svg
            className="h-12 w-12 animate-spin text-primary"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
          <p className="font-headline text-muted-foreground">Loading your exam prep hub...</p>
        </div>
      </div>
    );
  }

  const heroImage = placeholderImages.find(img => img.id === 'auth-hero');

  return (
    <div className="relative min-h-screen w-full lg:grid lg:grid-cols-2">
      <div className="flex flex-col items-center justify-center p-8 border-r-2 border-foreground">
        <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
          <div className="flex flex-col space-y-2 text-center">
            <div className="mx-auto flex items-center justify-center text-primary">
              <Target className="h-10 w-10" />
            </div>
            <h1 className="font-headline text-3xl font-bold tracking-tighter">Welcome to AmbiTrack</h1>
            <p className="text-muted-foreground">Where Productivity Meets Personality. Log in or sign up to begin.</p>
          </div>
          <AuthForm />
        </div>
      </div>
      <div className="hidden bg-muted lg:block relative">
        {heroImage && (
            <Image
                src={heroImage.imageUrl}
                alt={heroImage.description}
                fill
                className="object-cover grayscale"
                data-ai-hint={heroImage.imageHint}
                priority
            />
        )}
        <div className="relative z-10 flex h-full items-end justify-start p-12 bg-gradient-to-t from-black/80 to-transparent">
          <div className="text-white max-w-md bg-black/50 p-6">
            <h2 className="font-headline text-5xl font-bold leading-tight">Crack Your Dream Exam.</h2>
            <p className="mt-4 text-xl text-white/80">
              Structured preparation for IIT-JEE, NEET, UPSC, and more. Track your progress, build consistent habits, and stay motivated.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
