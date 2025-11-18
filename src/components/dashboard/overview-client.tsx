'use client';
import type { Goal, Habit, HabitCompletion } from '@/lib/types';
import { useUser } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import Link from 'next/link';
import { Button } from '../ui/button';
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartConfig } from '@/components/ui/chart';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts';
import { useMemo } from 'react';
import { format, subDays, getDay } from 'date-fns';
import { Check, BookOpen } from 'lucide-react';

type OverviewClientProps = {
  goals: Goal[];
  habits: Habit[];
  completions: HabitCompletion[];
};

export default function OverviewClient({ goals, habits, completions }: OverviewClientProps) {
  const { user } = useUser();

  const recentGoals = goals.slice(0, 5);
  
  const today = new Date();
  const todayStr = format(today, 'yyyy-MM-dd');
  const dayOfWeek = getDay(today);

  const todaysHabits = habits.filter(habit => {
    if (habit.schedule === 'daily') return true;
    if (Array.isArray(habit.schedule)) {
        return habit.schedule.includes(dayOfWeek);
    }
    return false;
  }).map(habit => {
    const isCompleted = completions.some(c => c.habitId === habit.id && c.date === todayStr);
    return {...habit, isCompleted};
  });

  const overallProgress = goals.length > 0
    ? goals.reduce((acc, goal) => acc + goal.progress, 0) / goals.length
    : 0;

  const chartData = useMemo(() => {
    const last7Days = Array.from({ length: 7 }).map((_, i) => subDays(new Date(), i)).reverse();
    return last7Days.map(day => {
        const dateStr = format(day, 'yyyy-MM-dd');
        const completedCount = completions.filter(c => c.date === dateStr).length;
        return {
            date: format(day, 'EEE'),
            completed: completedCount
        }
    });
  }, [completions]);

  const chartConfig: ChartConfig = {
    completed: {
      label: 'Habits Completed',
      color: 'hsl(var(--primary))',
    },
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-8">
      <div className="space-y-2">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Welcome, {user?.displayName?.split(' ')[0] || 'Aspirant'}!
        </h1>
        <p className="text-muted-foreground">Let's make today productive. Here's your prep overview.</p>
      </div>

      <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
        <Card className="lg:col-span-1 flex flex-col justify-between">
          <CardHeader>
            <CardTitle>Overall Goal Progress</CardTitle>
            <CardDescription>Your journey towards your main target.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center gap-4">
            <div className="relative h-32 w-32">
                <svg className="w-full h-full" viewBox="0 0 36 36" transform="rotate(-90)">
                    <path
                        className="text-muted/20"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3.5"
                    />
                    <path
                        className="text-primary"
                        stroke="currentColor"
                        strokeWidth="3.5"
                        strokeDasharray={`${overallProgress}, 100`}
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        strokeLinecap="round"
                    />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-3xl font-bold font-headline">{Math.round(overallProgress)}%</span>
                </div>
            </div>
            <p className="text-sm text-muted-foreground">{goals.length} active goals</p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Active Goals</CardTitle>
            <CardDescription>The milestones you're currently working on.</CardDescription>
          </CardHeader>
          <CardContent>
            {recentGoals.length > 0 ? (
              <div className="space-y-4">
                {recentGoals.map((goal) => (
                  <div key={goal.id}>
                    <div className="flex justify-between items-center mb-1">
                      <p className="font-semibold">{goal.title}</p>
                      <span className="text-sm font-medium text-muted-foreground">{Math.round(goal.progress)}%</span>
                    </div>
                    <Progress value={goal.progress} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 flex flex-col items-center justify-center h-full">
                <BookOpen className="h-12 w-12 text-muted-foreground" />
                <p className="mt-4 text-muted-foreground">No goals set yet. Let's define your mission!</p>
                <Button asChild variant="link" className="mt-2">
                    <Link href="/goals">Create a Goal</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
      <Card>
            <CardHeader>
                <CardTitle>Habit Consistency</CardTitle>
                <CardDescription>Your performance over the last 7 days.</CardDescription>
            </CardHeader>
            <CardContent>
                <ChartContainer config={chartConfig} className="h-64 w-full">
                    <ResponsiveContainer>
                        <BarChart data={chartData} margin={{ top: 20, right: 20, bottom: 0, left: -20 }}>
                            <CartesianGrid vertical={false} strokeDasharray="3 3" />
                            <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={10}/>
                            <YAxis tickLine={false} axisLine={false} allowDecimals={false} width={20}/>
                            <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                            <Bar dataKey="completed" fill="var(--color-completed)" radius={0} />
                        </BarChart>
                    </ResponsiveContainer>
                </ChartContainer>
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle>Today&apos;s Habits</CardTitle>
                <CardDescription>Tasks for {format(today, 'EEEE, MMMM d')}.</CardDescription>
            </CardHeader>
            <CardContent>
            {todaysHabits.length > 0 ? (
              <div className="space-y-3">
                {todaysHabits.map((habit) => (
                  <div key={habit.id} className="flex items-center justify-between rounded-none border-2 border-foreground bg-card/50 p-4">
                    <p className={`font-medium ${habit.isCompleted ? 'line-through text-muted-foreground' : ''}`}>{habit.title}</p>
                    <div className={`flex items-center justify-center w-6 h-6 rounded-none transition-colors ${habit.isCompleted ? 'bg-primary' : 'bg-muted'}`}>
                      {habit.isCompleted && <Check className="w-4 h-4 text-primary-foreground" />}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
                <div className="text-center py-8 flex flex-col items-center justify-center h-full">
                  <Check className="h-12 w-12 text-muted-foreground" />
                <p className="mt-4 text-muted-foreground">No habits for today. A perfect score!</p>
                <Button asChild variant="link" className="mt-2">
                    <Link href="/habits">Plan Your Week</Link>
                </Button>
              </div>
            )}
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
