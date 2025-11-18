
'use client';

import {
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  useSidebar,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { LogOut, LayoutDashboard, Target, CalendarCheck, Timer, Library, Users, Shield } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth, useUser } from '@/firebase';
import { signOut } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { cn } from '@/lib/utils';


export default function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const auth = useAuth();
  const { user } = useUser();
  const { state } = useSidebar();

  const handleSignOut = async () => {
    await signOut(auth);
    router.push('/');
  };
  
  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'A';
    return name.split(' ').map(n => n[0]).join('');
  }

  return (
    <>
      <SidebarHeader>
        <div className={cn("flex items-center", state === 'expanded' ? 'justify-between': 'justify-center')}>
            <Link href="/dashboard" className={cn("font-headline text-2xl font-bold text-primary dark:text-primary", state === 'collapsed' && 'hidden')}>
              AmbiTrack
            </Link>
            <SidebarTrigger />
        </div>
      </SidebarHeader>

      <SidebarMenu className="flex-1">
        <SidebarMenuItem>
          <Link href="/dashboard" passHref>
            <SidebarMenuButton isActive={pathname === '/dashboard'} tooltip={{children: 'Dashboard'}}>
              <LayoutDashboard />
              Dashboard
            </SidebarMenuButton>
          </Link>
        </SidebarMenuItem>
        <SidebarMenuItem>
          <Link href="/goals" passHref>
            <SidebarMenuButton isActive={pathname === '/goals'} tooltip={{children: 'Goals'}}>
              <Target />
              Goals
            </SidebarMenuButton>
          </Link>
        </SidebarMenuItem>
        <SidebarMenuItem>
          <Link href="/habits" passHref>
            <SidebarMenuButton isActive={pathname === '/habits'} tooltip={{children: 'Habits'}}>
              <CalendarCheck />
              Habits
            </SidebarMenuButton>
          </Link>
        </SidebarMenuItem>
        <SidebarMenuItem>
          <Link href="/pomodoro" passHref>
            <SidebarMenuButton isActive={pathname === '/pomodoro'} tooltip={{children: 'Pomodoro'}}>
              <Timer />
              Pomodoro
            </SidebarMenuButton>
          </Link>
        </SidebarMenuItem>
         <SidebarMenuItem>
          <Link href="/resources" passHref>
            <SidebarMenuButton isActive={pathname === '/resources'} tooltip={{children: 'Resources'}}>
              <Library />
              Resources
            </SidebarMenuButton>
          </Link>
        </SidebarMenuItem>
        <SidebarMenuItem>
          <Link href="/library" passHref>
            <SidebarMenuButton isActive={pathname === '/library'} tooltip={{children: 'Virtual Library'}}>
              <Users />
              Library
            </SidebarMenuButton>
          </Link>
        </SidebarMenuItem>
        <SidebarMenuItem>
          <Link href="/badges" passHref>
            <SidebarMenuButton isActive={pathname === '/badges'} tooltip={{children: 'Badges'}}>
              <Shield />
              Badges
            </SidebarMenuButton>
          </Link>
        </SidebarMenuItem>
      </SidebarMenu>

      <SidebarFooter className="p-2">
        <div className={cn("flex items-center gap-3 p-2 rounded-none", state === 'collapsed' && 'p-0 justify-center')}>
            <Avatar className="h-9 w-9 rounded-none">
              <AvatarImage src={user?.photoURL ?? undefined} />
              <AvatarFallback className="rounded-none">{getInitials(user?.displayName)}</AvatarFallback>
            </Avatar>
            <div className={cn("flex flex-col", state === 'collapsed' && 'hidden')}>
              <span className="text-sm font-semibold truncate">{user?.displayName ?? 'Aspirant'}</span>
              <span className="text-xs text-muted-foreground truncate">{user?.email}</span>
            </div>
        </div>
        <Button variant="ghost" onClick={handleSignOut} className={cn("w-full mt-2", state === 'expanded' ? 'justify-start' : 'justify-center')}>
          <LogOut className={cn(state === 'expanded' && 'mr-2')}/>
          {state === 'expanded' && 'Sign Out'}
        </Button>
      </SidebarFooter>
    </>
  );
}
