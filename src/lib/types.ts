import type { Timestamp } from 'firebase/firestore';

export type BadgeInfo = {
  earned: boolean;
  earnedAt?: Timestamp;
  currentStreak?: number;
  level?: number;
};

export type UserProfile = {
  id?: string;
  name: string;
  email: string;
  course: 'UPSC' | 'IIT-JEE' | 'NEET';
  badges?: {
    brahma_muhurta?: BadgeInfo;
    tapasya?: BadgeInfo;
    ziddi?: BadgeInfo;
    the_sniper?: BadgeInfo;
    syllabus_eater?: BadgeInfo;
    no_sunday?: BadgeInfo;
    night_owl?: BadgeInfo;
    krishnas_scholar?: BadgeInfo;
  }
}

export type Goal = {
  id?: string;
  userId: string;
  title: string;
  description: string;
  targetDate: Timestamp;
  progress: number; // 0-100
  createdAt: Timestamp;
};

export type Habit = {
  id?: string;
  userId: string;
  title: string;
  // 'daily' or specific days of the week
  schedule: 'daily' | number[]; 
  createdAt: Timestamp;
};

export type HabitCompletion = {
    id?: string;
    habitId: string;
    userId: string;
    date: string; // YYYY-MM-DD
}

export type VirtualLibraryUser = {
  id?: string;
  name: string;
  course: 'UPSC' | 'IIT-JEE' | 'NEET';
  status: 'focusing' | 'away';
}
