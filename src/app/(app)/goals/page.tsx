'use client';

import { useState } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import type { Goal } from '@/lib/types';
import {
  collection,
  query,
  doc,
  Timestamp,
  orderBy
} from 'firebase/firestore';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format } from 'date-fns';
import { addDocumentNonBlocking, updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase/non-blocking-updates';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Trash2, Pencil, Calendar as CalendarIcon, Loader2, Target, CheckCircle } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { Slider } from '@/components/ui/slider';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';

const goalSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().optional(),
  targetDate: z.date({ required_error: 'A target date is required.' }),
});

export default function GoalsPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  
  const [isDialogOpen, setDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  const goalsQuery = useMemoFirebase(() => 
    user ? query(collection(firestore, 'users', user.uid, 'goals'), orderBy('createdAt', 'desc')) : null,
    [firestore, user]
  );
  
  const { data: goals, isLoading: loading } = useCollection<Goal>(goalsQuery, {
    snapshotListenOptions: { includeMetadataChanges: true },
  });


  const form = useForm<z.infer<typeof goalSchema>>({
    resolver: zodResolver(goalSchema),
  });

  const handleOpenDialog = (goal: Goal | null = null) => {
    setEditingGoal(goal);
    if (goal) {
      form.reset({
        title: goal.title,
        description: goal.description,
        targetDate: goal.targetDate.toDate(),
      });
    } else {
      form.reset({ title: '', description: '', targetDate: undefined });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingGoal(null);
    form.reset();
  };

  const onSubmit = async (values: z.infer<typeof goalSchema>) => {
    if (!user) return;
    try {
      if (editingGoal) {
        const goalRef = doc(firestore, 'users', user.uid, 'goals', editingGoal.id!);
        updateDocumentNonBlocking(goalRef, {
          ...values,
          targetDate: Timestamp.fromDate(values.targetDate),
        });
        toast({ title: 'Success', description: 'Goal updated successfully.' });
      } else {
        const goalsCollection = collection(firestore, 'users', user.uid, 'goals');
        addDocumentNonBlocking(goalsCollection, {
          ...values,
          userId: user.uid,
          progress: 0,
          targetDate: Timestamp.fromDate(values.targetDate),
          createdAt: Timestamp.now(),
        });
        toast({ title: 'Success', description: 'Goal added successfully.' });
      }
      handleCloseDialog();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to save goal.' });
    }
  };

  const handleDelete = async (goalId: string) => {
    if(!user || !window.confirm('Are you sure you want to delete this goal?')) return;
    try {
        const goalRef = doc(firestore, 'users', user.uid, 'goals', goalId);
        deleteDocumentNonBlocking(goalRef);
        toast({ title: 'Success', description: 'Goal deleted.' });
    } catch (error) {
        toast({ variant: 'destructive', title: 'Error', description: 'Failed to delete goal.' });
    }
  };
  
  const handleProgressChange = async (goalId: string, newProgress: number[]) => {
    if (!user) return;
    const goalRef = doc(firestore, 'users', user.uid, 'goals', goalId);
    try {
        updateDocumentNonBlocking(goalRef, { progress: newProgress[0] });
    } catch (error) {
        toast({ variant: 'destructive', title: 'Error', description: 'Failed to update progress.' });
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-headline text-3xl font-bold tracking-tight">Your Mission Goals</h1>
          <p className="text-muted-foreground">Define and track your academic and personal objectives.</p>
        </div>
        <Button onClick={() => handleOpenDialog()}>
          <Plus className="mr-2 h-4 w-4" /> Add Goal
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-64" />)}
        </div>
      ) : !goals || goals.length === 0 ? (
        <div className="text-center py-16 border-2 border-dashed rounded-none bg-card">
            <Target className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-medium">No Goals Found</h3>
            <p className="mt-1 text-sm text-muted-foreground">Your mission starts here. Add your first goal to begin.</p>
            <Button className="mt-6" onClick={() => handleOpenDialog()}>
                <Plus className="mr-2 h-4 w-4" /> Add First Goal
            </Button>
        </div>
      ) : (
        <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-3">
          {goals.map((goal) => (
            <Card key={goal.id} className="flex flex-col bg-card/50 hover:shadow-[8px_8px_0px_0px_hsl(var(--foreground))] transition-shadow">
              <CardHeader>
                <CardTitle className="flex justify-between items-start">
                    <span className="flex items-center gap-2">
                      {goal.progress === 100 && <CheckCircle className="h-5 w-5 text-green-500" />}
                      {goal.title}
                    </span>
                    <div className="flex gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenDialog(goal)}>
                            <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(goal.id!)}>
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
                </CardTitle>
                <CardDescription>Target: {format(goal.targetDate.toDate(), 'PPP')}</CardDescription>
              </CardHeader>
              <CardContent className="flex-grow">
                <p className="text-sm text-muted-foreground">{goal.description}</p>
              </CardContent>
              <CardFooter className="flex-col items-start gap-2">
                <div className="w-full flex justify-between items-center text-sm">
                    <span className="font-medium">Progress</span>
                    <span className="font-mono font-semibold">{Math.round(goal.progress)}%</span>
                </div>
                <Slider
                  defaultValue={[goal.progress]}
                  max={100}
                  step={1}
                  onValueCommit={(value) => handleProgressChange(goal.id!, value)}
                />
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{editingGoal ? 'Edit Goal' : 'Add New Goal'}</DialogTitle>
            <DialogDescription>
              {editingGoal ? 'Update the details of your goal.' : 'Set a new objective for your exam preparation.'}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl><Input placeholder="e.g., Complete Physics Syllabus" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                        <Textarea placeholder="Describe the key chapters or topics." className="resize-none" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="targetDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Target Date</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={'outline'}
                            className={cn('w-full pl-3 text-left font-normal', !field.value && 'text-muted-foreground')}
                          >
                            {field.value ? format(field.value, 'PPP') : <span>Pick a date</span>}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) => date < new Date(new Date().setHours(0,0,0,0))}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={handleCloseDialog}>Cancel</Button>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {editingGoal ? 'Save Changes' : 'Create Goal'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
