
'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Play, Pause, RotateCcw, Settings } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const settingsSchema = z.object({
  pomodoro: z.coerce.number().min(1, 'Must be at least 1 minute').max(120),
  short: z.coerce.number().min(1, 'Must be at least 1 minute').max(30),
  long: z.coerce.number().min(1, 'Must be at least 1 minute').max(60),
});

type SettingsForm = z.infer<typeof settingsSchema>;

export default function PomodoroPage() {
  const [durations, setDurations] = useState({ pomodoro: 25, short: 5, long: 15 });
  const [mode, setMode] = useState<'pomodoro' | 'short' | 'long'>('pomodoro');
  const [time, setTime] = useState(durations.pomodoro * 60);
  const [isActive, setIsActive] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [pomodoroCount, setPomodoroCount] = useState(0);
  const [isSettingsOpen, setSettingsOpen] = useState(false);
  const { toast } = useToast();

  const settingsForm = useForm<SettingsForm>({
    resolver: zodResolver(settingsSchema),
    defaultValues: durations,
  });

  useEffect(() => {
    settingsForm.reset(durations);
  }, [durations, settingsForm]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const switchMode = useCallback((newMode: 'pomodoro' | 'short' | 'long') => {
    setIsActive(false);
    setIsFullScreen(false);
    setMode(newMode);
    switch (newMode) {
      case 'pomodoro':
        setTime(durations.pomodoro * 60);
        break;
      case 'short':
        setTime(durations.short * 60);
        break;
      case 'long':
        setTime(durations.long * 60);
        break;
    }
  }, [durations]);

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (isActive && time > 0) {
      interval = setInterval(() => {
        setTime((prevTime) => prevTime - 1);
      }, 1000);
    } else if (time === 0 && isActive) {
      if (mode === 'pomodoro') {
        const newCount = pomodoroCount + 1;
        setPomodoroCount(newCount);
        switchMode(newCount % 4 === 0 ? 'long' : 'short');
      } else {
        switchMode('pomodoro');
      }
      new Audio('/notification.mp3').play().catch(e => console.error("Could not play audio", e));
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, time, mode, pomodoroCount, switchMode]);
  
  useEffect(() => {
    document.title = `${formatTime(time)} - ${mode.charAt(0).toUpperCase() + mode.slice(1)} - AmbiTrack`;
  }, [time, mode]);

  const handleToggle = () => {
    if (!isActive && time > 0) {
      setIsFullScreen(true);
    } else {
      setIsFullScreen(false);
    }
    setIsActive(!isActive);
  };
  
  const handleExitFullScreen = () => {
    setIsActive(false);
    setIsFullScreen(false);
  }

  const handleReset = () => {
    setIsActive(false);
    setIsFullScreen(false);
    switch (mode) {
      case 'pomodoro':
        setTime(durations.pomodoro * 60);
        break;
      case 'short':
        setTime(durations.short * 60);
        break;
      case 'long':
        setTime(durations.long * 60);
        break;
    }
  };
  
  const handleSettingsSubmit = (values: SettingsForm) => {
    setDurations(values);
    setSettingsOpen(false);
    toast({ title: "Settings saved!", description: "Your timer durations have been updated." });
    // Reset current timer if it's not running
    if (!isActive) {
        switchMode(mode);
    }
  };

  if (isFullScreen) {
    return (
      <div 
        className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black text-white cursor-pointer"
        onClick={handleExitFullScreen}
      >
        <p className="font-mono text-[20vw] lg:text-[15rem] font-bold">{formatTime(time)}</p>
        <p className="absolute bottom-10 text-lg text-white/50">Click anywhere to exit</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-headline text-3xl font-bold tracking-tight">Pomodoro Timer</h1>
          <p className="text-muted-foreground">Focus on your studies with the Pomodoro Technique.</p>
        </div>
        <Dialog open={isSettingsOpen} onOpenChange={setSettingsOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="icon">
              <Settings />
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Timer Settings</DialogTitle>
              <DialogDescription>Customize your Pomodoro session durations (in minutes).</DialogDescription>
            </DialogHeader>
            <form onSubmit={settingsForm.handleSubmit(handleSettingsSubmit)}>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="pomodoro" className="text-right">Study</Label>
                  <Input id="pomodoro" type="number" {...settingsForm.register('pomodoro')} className="col-span-3" />
                </div>
                {settingsForm.formState.errors.pomodoro && <p className="col-start-2 col-span-3 text-sm text-destructive">{settingsForm.formState.errors.pomodoro.message}</p>}
                
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="short" className="text-right">Short Break</Label>
                  <Input id="short" type="number" {...settingsForm.register('short')} className="col-span-3" />
                </div>
                {settingsForm.formState.errors.short && <p className="col-start-2 col-span-3 text-sm text-destructive">{settingsForm.formState.errors.short.message}</p>}

                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="long" className="text-right">Long Break</Label>
                  <Input id="long" type="number" {...settingsForm.register('long')} className="col-span-3" />
                </div>
                 {settingsForm.formState.errors.long && <p className="col-start-2 col-span-3 text-sm text-destructive">{settingsForm.formState.errors.long.message}</p>}
              </div>
              <DialogFooter>
                <Button type="submit">Save Changes</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      <div className="flex justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-center">
              <Tabs defaultValue="pomodoro" value={mode} onValueChange={(value) => switchMode(value as any)} className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="pomodoro">Study</TabsTrigger>
                  <TabsTrigger value="short">Short Break</TabsTrigger>
                  <TabsTrigger value="long">Long Break</TabsTrigger>
                </TabsList>
              </Tabs>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center gap-8 py-10">
            <div className={cn("font-mono text-8xl md:text-9xl font-bold tracking-tighter transition-colors", isActive && "text-primary")}>
              {formatTime(time)}
            </div>
            <div className="flex items-center gap-4">
              <Button onClick={handleToggle} size="lg" className="w-32">
                {isActive ? <Pause className="mr-2" /> : <Play className="mr-2" />}
                {isActive ? 'Pause' : 'Start'}
              </Button>
              <Button onClick={handleReset} variant="outline" size="icon" className="h-14 w-14">
                <RotateCcw />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
