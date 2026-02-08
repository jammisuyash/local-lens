'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/icons';
import { PlusCircle, LogOut, User as UserIcon, HandHeart, AlertTriangle, MailCheck } from 'lucide-react';
import { useAuth, useUser, useDoc, useFirestore } from '@/firebase';
import { signOut, sendEmailVerification, GoogleAuthProvider } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { doc } from 'firebase/firestore';
import type { User } from '@/lib/types';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { useEffect, useMemo, useState } from 'react';
import { useToast } from '@/hooks/use-toast';


export default function Header() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const [isReady, setIsReady] = useState(false);

  const userProfileRef = useMemo(() => {
    if (!user || !firestore) return null;
    return doc(firestore, 'users', user.uid);
  }, [user, firestore]);

  const { data: userProfile, isLoading: isProfileLoading } = useDoc<User>(userProfileRef);

  useEffect(() => {
    if (!isUserLoading && !isProfileLoading) {
      setIsReady(true);
    }
  }, [isUserLoading, isProfileLoading]);


  const handleLogout = async () => {
    if(!auth) return;
    await signOut(auth);
    router.push('/login');
  };

  const handleResendVerification = async () => {
    if (user) {
      try {
        await sendEmailVerification(user);
        toast({
          title: 'Verification Email Sent',
          description: 'Check your inbox to verify your account.',
        });
      } catch (error: any) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: error.message,
        });
      }
    }
  };

  const getInitials = (name?: string) => {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  }
  
  const isGoogleProvider = user?.providerData?.some(p => p.providerId === GoogleAuthProvider.PROVIDER_ID);


  return (
    <header className="sticky top-0 z-50 w-full glass shadow-sm">
      <div className="container flex h-16 max-w-6xl items-center px-4 md:px-8">
        <Link href="/" className="mr-8 flex items-center space-x-2.5 transition-opacity hover:opacity-80">
          <Logo className="h-7 w-7 text-primary" />
          <span className="text-xl font-bold font-headline tracking-tight text-slate-900 dark:text-white">
            LocalLens
          </span>
        </Link>
        <div className="flex flex-1 items-center justify-end space-x-3">
          
          {isReady && (
            <>
              {user ? (
                 <div className='flex items-center gap-3'>
                    <Button asChild size="sm" className="hidden sm:flex rounded-full shadow-md px-5">
                      <Link href="/create-post">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        New Post
                      </Link>
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="relative h-10 w-10 rounded-full ring-2 ring-primary/10 ring-offset-2 transition-all hover:ring-primary/30">
                          <Avatar className="h-10 w-10 shadow-inner">
                            <AvatarImage src={userProfile?.avatarUrl || user.photoURL || undefined} alt={userProfile?.name || user.displayName || ''} />
                            <AvatarFallback className="bg-primary/5 text-primary font-bold">{getInitials(userProfile?.name || user.displayName)}</AvatarFallback>
                          </Avatar>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-64 mt-2 shadow-xl border-none p-2" align="end" forceMount>
                        <DropdownMenuLabel className="font-normal p-3">
                          <div className="flex flex-col space-y-1.5">
                            <p className="text-sm font-bold leading-none">{userProfile?.name || user.displayName || 'Neighbor'}</p>
                            {user.email && (
                              <div className="flex items-center">
                                <p className="text-xs leading-none text-muted-foreground truncate">
                                  {user.email}
                                </p>
                                {!isGoogleProvider && (
                                  user.emailVerified ? (
                                    <MailCheck className="h-3 w-3 ml-1.5 text-emerald-500" />
                                  ) : (
                                    <AlertTriangle className="h-3 w-3 ml-1.5 text-amber-500" />
                                  )
                                )}
                              </div>
                            )}
                          </div>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator className="bg-slate-100" />
                        <div className="p-1">
                          {!user.emailVerified && !isGoogleProvider && (
                            <DropdownMenuItem onClick={handleResendVerification} className="rounded-md text-amber-600 focus:bg-amber-50 focus:text-amber-700">
                                <AlertTriangle className="mr-2.5 h-4 w-4" />
                                <span>Verify Email</span>
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => router.push(`/profile/${user.uid}`)} className="rounded-md cursor-pointer">
                            <UserIcon className="mr-2.5 h-4 w-4" />
                            <span>My Profile</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => router.push('/volunteer-hub')} className="rounded-md cursor-pointer">
                            <HandHeart className="mr-2.5 h-4 w-4" />
                            <span>Volunteer Hub</span>
                          </DropdownMenuItem>
                        </div>
                        <DropdownMenuSeparator className="bg-slate-100" />
                        <div className="p-1">
                          <DropdownMenuItem onClick={handleLogout} className="rounded-md text-destructive focus:bg-destructive/10 cursor-pointer">
                            <LogOut className="mr-2.5 h-4 w-4" />
                            <span>Log out</span>
                          </DropdownMenuItem>
                        </div>
                      </DropdownMenuContent>
                    </DropdownMenu>
                 </div>
              ) : (
                <Button variant="default" asChild className="rounded-full px-6">
                  <Link href="/login">Sign In</Link>
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
}