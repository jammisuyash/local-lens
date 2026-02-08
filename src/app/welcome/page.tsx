'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Logo } from '@/components/icons';
import { useUser, useDoc, useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';

const quotes = [
    "The greatness of a community is most accurately measured by the compassionate actions of its members.",
    "The best way to find yourself is to lose yourself in the service of others.",
    "We cannot live only for ourselves. A thousand fibers connect us with our fellow men.",
    "The service you do for others is the rent you pay for your room here on Earth.",
    "Ask not what your country can do for you – ask what you can do for your country.",
];

export default function WelcomePage() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const [quote, setQuote] = useState('');

  // Properly memoize the user profile ref to avoid infinite render loops
  const userProfileDocRef = useMemo(() => {
    if (!user || !firestore) return null;
    return doc(firestore, 'users', user.uid);
  }, [user, firestore]);

  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileDocRef);
  
  useEffect(() => {
    setQuote(quotes[Math.floor(Math.random() * quotes.length)]);
  }, []);

  useEffect(() => {
    if (isUserLoading || isProfileLoading) {
      return;
    }

    const timer = setTimeout(() => {
      if (user) {
        if (userProfile?.name) {
          router.push('/role-selection');
        } else {
          router.push('/complete-profile');
        }
      } else {
        router.push('/login');
      }
    }, 4000);

    return () => clearTimeout(timer);
  }, [router, user, userProfile, isUserLoading, isProfileLoading]);

  return (
    <div className="flex h-screen flex-col items-center justify-center gap-6 bg-background overflow-hidden p-4 text-center">
      <div 
        style={{ animationFillMode: 'forwards' }}
        className="flex animate-in fade-in zoom-in-75 duration-1000 items-center gap-4 text-4xl font-bold font-headline"
      >
        <Logo className="h-12 w-12 text-primary" />
        <span className="sr-only">LocalLens</span>
      </div>
      <div 
        style={{ animationFillMode: 'forwards' }}
        className="flex animate-in fade-in slide-in-from-bottom-10 duration-1000 delay-500 items-center gap-4 text-4xl font-bold font-headline"
      >
        <span>Welcome to LocalLens</span>
      </div>
      {quote && (
        <p 
          style={{ animationFillMode: 'forwards' }}
          className="animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-1000 text-lg text-muted-foreground max-w-2xl"
        >
          &ldquo;{quote}&rdquo;
        </p>
      )}
    </div>
  );
}
