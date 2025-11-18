'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { getGoalAdvice } from '@/ai/flows/ai-powered-goal-advice';
import { useToast } from '@/hooks/use-toast';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Bot, Loader2, Sparkles, Wand2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';

const adviceSchema = z.object({
  goal: z.string().min(5, 'Please describe your main exam goal.'),
  currentProgress: z.string().min(10, 'Please describe your progress in a bit more detail.'),
  specificProblem: z.string().optional(),
});

export default function AiAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [advice, setAdvice] = useState<string | null>(null);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof adviceSchema>>({
    resolver: zodResolver(adviceSchema),
    defaultValues: {
      goal: '',
      currentProgress: '',
      specificProblem: '',
    },
  });

  const onSubmit = async (values: z.infer<typeof adviceSchema>) => {
    setIsLoading(true);
    setAdvice(null);
    try {
      const result = await getGoalAdvice(values);
      setAdvice(result.advice);
    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Uh oh! Something went wrong.',
        description: 'There was a problem getting your advice. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      form.reset();
      setAdvice(null);
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          size="icon"
          className="fixed bottom-6 right-6 h-14 w-14 shadow-lg"
        >
          <Wand2 className="h-7 w-7" />
          <span className="sr-only">Open AI Mentor</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-headline text-2xl">
            <Sparkles className="h-6 w-6 text-primary" />
            AI Prep Mentor
          </DialogTitle>
          <DialogDescription>
            Feeling stuck? Describe your challenge to get personalized guidance from your AI mentor.
          </DialogDescription>
        </DialogHeader>
        {advice ? (
            <div className='py-4 space-y-4'>
                <Card className="bg-muted/50 max-h-[50vh] overflow-y-auto">
                    <CardHeader>
                      <CardTitle className="text-lg">Your Personalized Strategy</CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm whitespace-pre-wrap font-light">
                        {advice}
                    </CardContent>
                </Card>
                <Button variant="outline" onClick={() => setAdvice(null)}>Ask again</Button>
            </div>
        ) : (
            <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              <FormField
                control={form.control}
                name="goal"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>What is your primary exam goal?</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Crack NEET 2025" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="currentProgress"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>How is your preparation going?</FormLabel>
                    <FormControl>
                      <Textarea placeholder="e.g., I have completed 60% of the Physics syllabus but am weak in electromagnetism." className="resize-none" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="specificProblem"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>What is your biggest challenge right now? (Optional)</FormLabel>
                    <FormControl>
                      <Textarea placeholder="e.g., I'm finding it hard to stay consistent with my revision." className="resize-none" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="submit" disabled={isLoading} className="w-full sm:w-auto">
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating Advice...
                    </>
                  ) : (
                    'Get Advice'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
