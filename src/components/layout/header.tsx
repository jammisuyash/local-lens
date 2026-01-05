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

  // This effect determines if the UI should be rendered.
  // It waits until both user auth state and profile data loading are complete.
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
          description: 'Please check your inbox to verify your email address.',
        });
      } catch (error: any) {
        toast({
          variant: 'destructive',
          title: 'Error Sending Email',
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
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 max-w-6xl items-center">
        <Link href="/" className="mr-6 flex items-center space-x-2">
          <Logo className="h-6 w-6 text-primary" />
          <span className="font-bold sm:inline-block font-headline">
            LocalLens
          </span>
        </Link>
        <div className="flex flex-1 items-center justify-end space-x-2">
          
          {isReady && (
            <>
              {user ? (
                 <div className='flex items-center gap-2'>
                    <Button asChild size="sm">
                      <Link href="/create-post">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        New Post
                      </Link>
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="relative h-9 w-9 rounded-full">
                          <Avatar className="h-9 w-9">
                            <AvatarImage src={userProfile?.avatarUrl || user.photoURL || undefined} alt={userProfile?.name || user.displayName || ''} />
                            <AvatarFallback>{getInitials(userProfile?.name || user.displayName)}</AvatarFallback>
                          </Avatar>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-56" align="end" forceMount>
                        <DropdownMenuLabel className="font-normal">
                          <div className="flex flex-col space-y-1">
                            <p className="text-sm font-medium leading-none">{userProfile?.name || user.displayName}</p>
                            {user.email && (
                              <div className="flex items-center">
                                <p className="text-xs leading-none text-muted-foreground truncate">
                                  {user.email}
                                </p>
                                {!isGoogleProvider && (
                                  user.emailVerified ? (
                                    <MailCheck className="h-3 w-3 ml-1 text-green-500" />
                                  ) : (
                                    <AlertTriangle className="h-3 w-3 ml-1 text-yellow-500" />
                                  )
                                )}
                              </div>
                            )}
                          </div>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        {!user.emailVerified && !isGoogleProvider && (
                          <DropdownMenuItem onClick={handleResendVerification} className="text-yellow-600 focus:bg-yellow-50 focus:text-yellow-700">
                              <AlertTriangle className="mr-2 h-4 w-4" />
                              <span>Verify Email</span>
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => router.push('/complete-profile')}>
                          <UserIcon className="mr-2 h-4 w-4" />
                          <span>Profile</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => router.push('/volunteer-hub')}>
                          <HandHeart className="mr-2 h-4 w-4" />
                          <span>Volunteer Hub</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={handleLogout}>
                          <LogOut className="mr-2 h-4 w-4" />
                          <span>Log out</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                 </div>
              ) : (
                <Button variant="secondary" asChild>
                  <Link href="/login">Login</Link>
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
}

    