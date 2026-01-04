'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Logo } from '@/components/icons';

export default function WelcomePage() {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      router.push('/complete-profile');
    }, 3000); // 3-second delay to let the animation play out

    return () => clearTimeout(timer);
  }, [router]);

  return (
    <div className="flex h-screen flex-col items-center justify-center gap-6 bg-background overflow-hidden">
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
        <span>LocalLens</span>
      </div>
      <p 
        style={{ animationFillMode: 'forwards' }}
        className="animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-2000 text-lg text-muted-foreground"
      >
        Welcome! Let's get you set up.
      </p>
    </div>
  );
}
