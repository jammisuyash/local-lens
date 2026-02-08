
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/icons';
import { PlusCircle, LogOut, User as UserIcon, HandHeart, AlertTriangle, MailCheck, ChevronDown } from 'lucide-react';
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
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
          description: 'Please check your inbox to verify your account.',
        });
      } catch (error: any) {
        toast({
          variant: 'destructive',
          title: 'Verification Failed',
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
    <header className="sticky top-0 z-50 w-full glass">
      <div className="container flex h-20 max-w-6xl items-center px-6 md:px-8">
        <Link href="/" className="mr-10 flex items-center space-x-3 transition-transform active:scale-95">
          <div className="bg-primary p-1.5 rounded-xl shadow-lg shadow-primary/20">
            <Logo className="h-6 w-6 text-white" />
          </div>
          <span className="text-2xl font-black font-headline tracking-tighter text-slate-900 dark:text-white">
            LocalLens
          </span>
        </Link>
        
        <div className="flex flex-1 items-center justify-end space-x-4">
          {isReady && (
            <>
              {user ? (
                 <div className='flex items-center gap-4'>
                    <Button asChild size="sm" className="hidden md:flex rounded-full shadow-xl shadow-primary/20 px-6 font-black h-11">
                      <Link href="/create-post">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        REPORT ISSUE
                      </Link>
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="relative flex items-center gap-2 h-12 pr-1 pl-4 rounded-full bg-slate-50 hover:bg-slate-100 transition-all ring-1 ring-slate-200">
                          <span className="text-sm font-bold text-slate-700 hidden sm:inline-block">
                             {userProfile?.name?.split(' ')[0] || 'Menu'}
                          </span>
                          <Avatar className="h-9 w-9 shadow-inner border border-white">
                            <AvatarImage src={userProfile?.avatarUrl || user.photoURL || undefined} alt={userProfile?.name || user.displayName || ''} />
                            <AvatarFallback className="bg-primary/5 text-primary font-black text-xs">{getInitials(userProfile?.name || user.displayName)}</AvatarFallback>
                          </Avatar>
                          <ChevronDown className="h-4 w-4 text-slate-400 mr-2" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-72 mt-2 social-card p-3" align="end" forceMount>
                        <DropdownMenuLabel className="font-normal p-4 pt-2">
                          <div className="flex flex-col space-y-2">
                            <p className="text-base font-black leading-none text-slate-900">{userProfile?.name || user.displayName || 'Neighbor'}</p>
                            {user.email && (
                              <div className="flex items-center gap-2">
                                <p className="text-xs font-medium text-slate-500 truncate max-w-[180px]">
                                  {user.email}
                                </p>
                                {!isGoogleProvider && (
                                  user.emailVerified ? (
                                    <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 h-4 px-1.5 border-emerald-100"><MailCheck className="h-2.5 w-2.5 mr-1" /> Verified</Badge>
                                  ) : (
                                    <Badge variant="secondary" className="bg-amber-50 text-amber-700 h-4 px-1.5 border-amber-100"><AlertTriangle className="h-2.5 w-2.5 mr-1" /> Unverified</Badge>
                                  )
                                )}
                              </div>
                            )}
                          </div>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator className="bg-slate-100 mx-2" />
                        <div className="p-2 space-y-1">
                          {!user.emailVerified && !isGoogleProvider && (
                            <DropdownMenuItem onClick={handleResendVerification} className="rounded-xl p-3 text-amber-600 focus:bg-amber-50 focus:text-amber-700 cursor-pointer transition-colors">
                                <AlertTriangle className="mr-3 h-4 w-4" />
                                <span className="font-bold text-sm">Verify Email Address</span>
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => router.push(`/profile/${user.uid}`)} className="rounded-xl p-3 cursor-pointer hover:bg-slate-50 transition-colors">
                            <UserIcon className="mr-3 h-4 w-4 text-primary" />
                            <span className="font-bold text-sm text-slate-700">My Community Profile</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => router.push('/volunteer-hub')} className="rounded-xl p-3 cursor-pointer hover:bg-slate-50 transition-colors">
                            <HandHeart className="mr-3 h-4 w-4 text-primary" />
                            <span className="font-bold text-sm text-slate-700">Volunteer Central</span>
                          </DropdownMenuItem>
                        </div>
                        <DropdownMenuSeparator className="bg-slate-100 mx-2" />
                        <div className="p-2">
                          <DropdownMenuItem onClick={handleLogout} className="rounded-xl p-3 text-destructive focus:bg-destructive/10 cursor-pointer transition-colors font-bold text-sm">
                            <LogOut className="mr-3 h-4 w-4" />
                            <span>Sign Out</span>
                          </DropdownMenuItem>
                        </div>
                      </DropdownMenuContent>
                    </DropdownMenu>
                 </div>
              ) : (
                <Button variant="default" asChild className="rounded-full px-8 font-black h-11 shadow-lg shadow-primary/20">
                  <Link href="/login">Get Started</Link>
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
}
