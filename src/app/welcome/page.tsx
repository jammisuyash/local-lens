'use client';

import { useEffect, useState } from 'react';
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

  // Get user profile to check if it's complete
  const userProfileRef = useDoc(user && firestore ? doc(firestore, 'users', user.uid) : null);
  const { data: userProfile, isLoading: isProfileLoading } = userProfileRef;
  
  useEffect(() => {
    // Pick a random quote on component mount
    setQuote(quotes[Math.floor(Math.random() * quotes.length)]);

    if (isUserLoading || isProfileLoading) {
      return; // Wait until we know user and profile status
    }

    const timer = setTimeout(() => {
      if (user) {
        // If user profile is complete (has a name), go to role selection, otherwise complete profile
        if (userProfile?.name) {
          router.push('/role-selection');
        } else {
          router.push('/complete-profile');
        }
      } else {
        // If no user found after loading, go to login
        router.push('/login');
      }
    }, 4000); // 4-second delay for animations and quote reading

    return () => clearTimeout(timer);
  }, [router, user, userProfile, isUserLoading, isProfileLoading]);

  return (
    <div className="flex h-screen flex-col items-center justify-center gap-6 bg-background overflow-hidden p-4 text-center">
      <div 
        style={{ animationFillMode: 'forwards' }}
        className="flex animate-in fade-in zoom-in-75 duration-1500 items-center gap-4 text-4xl font-bold font-headline"
      >
        <Logo className="h-12 w-12 text-primary" />
        <span className="sr-only">LocalLens</span>
      </div>
      <div 
        style={{ animationFillMode: 'forwards' }}
        className="flex animate-in fade-in slide-in-from-bottom-10 duration-1000 delay-1000 items-center gap-4 text-4xl font-bold font-headline"
      >
        <span>Welcome to LocalLens</span>
      </div>
      {quote && (
        <p 
          style={{ animationFillMode: 'forwards' }}
          className="animate-in fade-in slide-in-from-bottom-8 duration-1500 delay-2000 text-lg text-muted-foreground max-w-2xl"
        >
          &ldquo;{quote}&rdquo;
        </p>
      )}
    </div>
  );
}

    