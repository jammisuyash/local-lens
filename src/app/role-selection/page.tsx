'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { HandHeart, Megaphone } from 'lucide-react';
import { Logo } from '@/components/icons';

export default function RoleSelectionPage() {
  const router = useRouter();

  return (
    <div className="container mx-auto flex max-w-2xl flex-col items-center justify-center py-10 min-h-[calc(100vh-4rem)]">
        <div className="flex items-center gap-2 text-3xl font-semibold font-headline mb-8">
            <Logo className="h-9 w-9 text-primary" />
            Welcome to LocalLens
        </div>
        <Card className="w-full text-center">
            <CardHeader>
            <CardTitle className="font-headline text-2xl">How would you like to start?</CardTitle>
            <CardDescription>
                Choose how you want to engage with your community.
            </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex flex-col items-center p-6 border rounded-lg hover:shadow-lg transition-shadow">
                    <HandHeart className="h-12 w-12 text-primary mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Become a Volunteer</h3>
                    <p className="text-muted-foreground text-sm mb-4">
                        Join local heroes and help resolve community issues.
                    </p>
                    <Button className="w-full" onClick={() => router.push('/volunteer-hub')}>
                        I want to volunteer
                    </Button>
                </div>
                <div className="flex flex-col items-center p-6 border rounded-lg hover:shadow-lg transition-shadow">
                    <Megaphone className="h-12 w-12 text-accent-foreground mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Report an Issue</h3>
                    <p className="text-muted-foreground text-sm mb-4">
                        See what’s happening in your area and post about new issues.
                    </p>
                    <Button variant="secondary" className="w-full" onClick={() => router.push('/')}>
                        Report a problem
                    </Button>
                </div>
            </CardContent>
        </Card>
    </div>
  );
}
