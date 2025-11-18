'use client';

import { useState, useEffect } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import type { Habit, HabitCompletion } from '@/lib/types';
import {
  collection,
  query,
  where,
  doc,
  writeBatch,
  Timestamp,
  getDocs,
  orderBy,
} from 'firebase/firestore';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format, isToday } from 'date-fns';
import { addDocumentNonBlocking, deleteDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, Pencil, CalendarCheck, Loader2, Dumbbell } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const habitSchema = z.object({
    title: z.string().min(3, 'Title must be at least 3 characters'),
    scheduleType: z.enum(['daily', 'weekly']),
    weeklySchedule: z.array(z.number()).optional(),
  }).refine(data => {
    if (data.scheduleType === 'weekly') {
      return data.weeklySchedule && data.weeklySchedule.length > 0;
    }
    return true;
  }, {
    message: 'Please select at least one day for a weekly habit.',
    path: ['weeklySchedule'],
  });

type FormValues = z.infer<typeof habitSchema>;

export default function HabitsPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [isDialogOpen, setDialogOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  const habitsQuery = useMemoFirebase(() => 
    user ? query(collection(firestore, 'users', user.uid, 'habits'), orderBy('createdAt')) : null,
    [firestore, user]
  );
  const completionsQuery = useMemoFirebase(() =>
    user ? query(collection(firestore, 'users', user.uid, 'habitCompletions')) : null,
    [firestore, user]
  );
  
  const { data: habits, isLoading: habitsLoading } = useCollection<Habit>(habitsQuery);
  const { data: completions, isLoading: completionsLoading } = useCollection<HabitCompletion>(completionsQuery, {
      snapshotListenOptions: { includeMetadataChanges: true }
  });

  const loading = habitsLoading || completionsLoading;

  const form = useForm<FormValues>({ resolver: zodResolver(habitSchema), defaultValues: { scheduleType: 'daily' } });

  const handleOpenDialog = (habit: Habit | null = null) => {
    setEditingHabit(habit);
    if (habit) {
      const isDaily = habit.schedule === 'daily';
      form.reset({
        title: habit.title,
        scheduleType: isDaily ? 'daily' : 'weekly',
        weeklySchedule: isDaily ? [] : habit.schedule as number[],
      });
    } else {
      form.reset({ title: '', scheduleType: 'daily', weeklySchedule: [] });
    }
    setDialogOpen(true);
  };
  
  const onSubmit = async (values: FormValues) => {
    if (!user) return;
    const schedule = values.scheduleType === 'daily' ? 'daily' : values.weeklySchedule!;
    try {
      if (editingHabit) {
        const habitRef = doc(firestore, 'users', user.uid, 'habits', editingHabit.id!);
        updateDocumentNonBlocking(habitRef, { title: values.title, schedule });
        toast({ title: 'Success', description: 'Habit updated.' });
      } else {
        const habitsCollection = collection(firestore, 'users', user.uid, 'habits');
        addDocumentNonBlocking(habitsCollection, { title: values.title, schedule, userId: user.uid, createdAt: Timestamp.now() });
        toast({ title: 'Success', description: 'Habit created.' });
      }
      setDialogOpen(false);
      setEditingHabit(null);
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error', description: 'Could not save habit.' });
    }
  };

  const handleDeleteHabit = async (habitId: string) => {
    if (!user || !window.confirm('Delete this habit? This will also remove all its completion records.')) return;
    try {
        const batch = writeBatch(firestore);
        const habitRef = doc(firestore, 'users', user.uid, 'habits', habitId);
        batch.delete(habitRef);

        const completionsQueryRef = query(collection(firestore, 'users', user.uid, 'habitCompletions'), where('habitId', '==', habitId));
        const completionsSnapshot = await getDocs(completionsQueryRef);
        completionsSnapshot.forEach(doc => batch.delete(doc.ref));

        await batch.commit();
        toast({ title: 'Success', description: 'Habit deleted.' });
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to delete habit.' });
    }
  };

  const handleToggleCompletion = async (habitId: string, date: string, isCompleted: boolean) => {
    if(!user) return;
    const completionsCollection = collection(firestore, 'users', user.uid, 'habitCompletions');
    if(isCompleted) {
        const completion = completions?.find(c => c.habitId === habitId && c.date === date);
        if(completion?.id) {
            const completionRef = doc(firestore, 'users', user.uid, 'habitCompletions', completion.id);
            deleteDocumentNonBlocking(completionRef);
        }
    } else {
        addDocumentNonBlocking(completionsCollection, { habitId, date, userId: user.uid });
    }
  };

  const dayOfWeek = selectedDate ? selectedDate.getDay() : -1;
  const dateStr = selectedDate ? format(selectedDate, 'yyyy-MM-dd') : '';
  const habitsForSelectedDay = habits?.filter(h => h.schedule === 'daily' || (Array.isArray(h.schedule) && h.schedule.includes(dayOfWeek))) ?? [];

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-headline text-3xl font-bold tracking-tight">Study Habits</h1>
          <p className="text-muted-foreground">Build the discipline needed for exam success.</p>
        </div>
        <Button onClick={() => handleOpenDialog()}><Plus className="mr-2 h-4 w-4" /> Add Habit</Button>
      </div>
      <div className="grid gap-8 md:grid-cols-3">
        <div className="md:col-span-2">
            <Card>
                <CardHeader><CardTitle>My Study Routine</CardTitle><CardDescription>All your configured habits in one place.</CardDescription></CardHeader>
                <CardContent>
                    {loading ? <Skeleton className="h-40" /> : habits && habits.length > 0 ? (
                        <div className="space-y-4">
                        {habits.map(habit => (
                            <div key={habit.id} className="flex items-center justify-between rounded-none border-2 border-foreground bg-card/50 p-4">
                                <div>
                                    <p className="font-semibold">{habit.title}</p>
                                    <p className="text-sm text-muted-foreground">{habit.schedule === 'daily' ? 'Daily' : habit.schedule.map(d => weekDays[d]).join(', ')}</p>
                                </div>
                                <div className="flex gap-1">
                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenDialog(habit)}><Pencil className="h-4 w-4" /></Button>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDeleteHabit(habit.id!)}><Trash2 className="h-4 w-4" /></Button>
                                </div>
                            </div>
                        ))}
                        </div>
                    ) : (
                        <div className="text-center py-10 border-2 border-dashed rounded-none">
                            <Dumbbell className="mx-auto h-12 w-12 text-muted-foreground" />
                            <h3 className="mt-4 text-lg font-medium">No Habits Found</h3>
                            <p className="mt-1 text-sm text-muted-foreground">Consistency is key. Add a habit to start building your routine.</p>
                             <Button className="mt-6" onClick={() => handleOpenDialog()}>
                                <Plus className="mr-2 h-4 w-4" /> Add First Habit
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
        <div>
            <Card>
                <CardContent className="p-0">
                    <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={setSelectedDate}
                        className="p-3"
                        modifiers={{ 
                            completed: completions?.map(c => new Date(c.date.replace(/-/g, '/'))) ?? [],
                            today: new Date()
                        }}
                        modifiersStyles={{ 
                            completed: { 
                                color: 'hsl(var(--primary-foreground))',
                                backgroundColor: 'hsl(var(--primary))' 
                            },
                            today: {
                                fontWeight: 'bold',
                                color: 'hsl(var(--accent-foreground))'
                            }
                        }}
                        
                    />
                </CardContent>
            </Card>
            {selectedDate && (
                <Card className="mt-8">
                    <CardHeader><CardTitle>Tasks for {format(selectedDate, 'PPP')}</CardTitle></CardHeader>
                    <CardContent>
                        {loading ? <Skeleton className="h-20" /> : habitsForSelectedDay.length > 0 ? (
                            <div className="space-y-3">
                                {habitsForSelectedDay.map(habit => {
                                    const isCompleted = completions?.some(c => c.habitId === habit.id && c.date === dateStr) ?? false;
                                    return (
                                        <div key={habit.id} className="flex items-center space-x-3 p-3 rounded-none border-2 border-foreground bg-card/50">
                                            <Checkbox id={`${habit.id}-${dateStr}`} checked={isCompleted} onCheckedChange={() => handleToggleCompletion(habit.id!, dateStr, isCompleted)} />
                                            <label htmlFor={`${habit.id}-${dateStr}`} className={`text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 ${isCompleted ? 'line-through text-muted-foreground' : ''}`}>
                                                {habit.title}
                                            </label>
                                        </div>
                                    )
                                })}
                            </div>
                        ) : <p className="text-sm text-muted-foreground text-center pt-4">No habits scheduled for this day.</p>}
                    </CardContent>
                </Card>
            )}
        </div>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={v => v ? setDialogOpen(true) : (setDialogOpen(false), setEditingHabit(null))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingHabit ? 'Edit Habit' : 'Add New Habit'}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField control={form.control} name="title" render={({ field }) => (
                    <FormItem><FormLabel>Habit Title</FormLabel><FormControl><Input placeholder="e.g., Solve 20 Physics MCQs" {...field} /></FormControl><FormMessage /></FormItem>
                )}/>
                <FormField control={form.control} name="scheduleType" render={({ field }) => (
                    <FormItem className="space-y-3"><FormLabel>Frequency</FormLabel><FormControl>
                        <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex gap-4">
                            <FormItem className="flex items-center space-x-3 space-y-0"><FormControl><RadioGroupItem value="daily" /></FormControl><FormLabel className="font-normal">Daily</FormLabel></FormItem>
                            <FormItem className="flex items-center space-x-3 space-y-0"><FormControl><RadioGroupItem value="weekly" /></FormControl><FormLabel className="font-normal">Specific Days</FormLabel></FormItem>
                        </RadioGroup>
                    </FormControl><FormMessage /></FormItem>
                )}/>
                {form.watch('scheduleType') === 'weekly' && (
                    <FormField control={form.control} name="weeklySchedule" render={() => (
                        <FormItem><FormLabel>Days of the week</FormLabel>
                        <div className="grid grid-cols-4 gap-2 pt-2">
                            {weekDays.map((day, index) => (
                                <FormField key={index} control={form.control} name="weeklySchedule" render={({ field }) => (
                                    <FormItem key={index} className="flex flex-row items-center space-y-0">
                                        <FormControl>
                                            <Checkbox
                                                checked={field.value?.includes(index)}
                                                onCheckedChange={(checked) => {
                                                    return checked
                                                    ? field.onChange([...(field.value || []), index])
                                                    : field.onChange(field.value?.filter((value) => value !== index))
                                                }}
                                            />
                                        </FormControl>
                                        <FormLabel className="font-normal pl-2">{day}</FormLabel>
                                    </FormItem>
                                )}/>
                            ))}
                        </div><FormMessage /></FormItem>
                    )}/>
                )}
                <DialogFooter>
                    <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Save Habit
                    </Button>
                </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
