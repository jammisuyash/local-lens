'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useRouter } from 'next/navigation';
import { Loader, MapPin } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useFirestore, useUser, setDocumentNonBlocking, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useLocation } from '@/hooks/use-location';

const formSchema = z.object({
  name: z.string().min(2, {
    message: 'Name must be at least 2 characters.',
  }),
});

export default function CompleteProfilePage() {
  const { toast } = useToast();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const { location, error: locationError } = useLocation();

  const userDocRef = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return doc(firestore, 'users', user.uid);
  }, [user, firestore]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userDocRef);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
    },
  });

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.replace('/login');
    }
  }, [user, isUserLoading, router]);

  useEffect(() => {
    if (userProfile?.name) {
      form.reset({ name: userProfile.name });
    }
  }, [userProfile, form]);


  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!user || !firestore) {
      toast({
        variant: 'destructive',
        title: 'Authentication Error',
        description: 'You must be logged in to complete your profile.',
      });
      return;
    }

    setIsSubmitting(true);
    
    const userDocRef = doc(firestore, 'users', user.uid);
    
    const userData: any = {
      id: user.uid,
      name: values.name,
      email: user.email,
    };

    if (location) {
      userData.latitude = location.latitude;
      userData.longitude = location.longitude;
    }

    setDocumentNonBlocking(userDocRef, userData, { merge: true });

    toast({
      title: 'Profile Updated!',
      description: 'Your profile has been successfully saved.',
    });
    
    router.push('/');
  }

  if (isUserLoading || isProfileLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="container mx-auto flex max-w-sm items-center justify-center py-10 min-h-[calc(100vh-4rem)]">
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="font-headline text-2xl">Complete Your Profile</CardTitle>
          <CardDescription>
            Welcome! Please enter your name to continue. Your location helps us find nearby community issues.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Jane Doe" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormItem>
                <FormLabel>Location</FormLabel>
                <div className="flex items-center gap-2 rounded-md border border-dashed p-3 text-muted-foreground">
                  <MapPin className="h-5 w-5 text-primary" />
                  {location && <span className="text-sm">Your location is successfully tagged.</span>}
                  {locationError && <span className="text-sm text-destructive">Could not get location: {locationError.message}</span>}
                  {!location && !locationError && <span className="text-sm">Getting your location...</span>}
                </div>
              </FormItem>

              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader className="mr-2 h-4 w-4 animate-spin" />}
                Save and Continue
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
