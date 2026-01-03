'use client';

import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFirestore, useUser, setDocumentNonBlocking, useCollection, useMemoFirebase } from '@/firebase';
import { doc, collection, query, where, getDocs, writeBatch } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { HandHeart, Loader, MapPin } from 'lucide-react';
import { useLocation } from '@/hooks/use-location';
import { calculateDistance } from '@/lib/utils';
import type { User } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';

interface VolunteerWithDistance extends User {
  distance?: number;
}

export default function VolunteerHubPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { location } = useLocation();
  const { toast } = useToast();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isClient, setIsClient] = useState(false);
  
  const userDocRef = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return doc(firestore, 'users', user.uid);
  }, [user, firestore]);

  const volunteersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'users'), where('isVolunteer', '==', true));
  }, [firestore]);

  const { data: volunteers, isLoading: isLoadingVolunteers } = useCollection<User>(volunteersQuery);

  const isRegisteredVolunteer = useMemo(() => {
    if (!user || !volunteers) return false;
    return volunteers.some(v => v.id === user.uid);
  }, [user, volunteers]);

  useEffect(() => {
    setIsClient(true);
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

  const handleRegister = async () => {
    if (!user || !firestore || !location) {
      toast({
        variant: 'destructive',
        title: 'Could not register',
        description: 'You must be logged in and have location services enabled.',
      });
      return;
    }
    setIsSubmitting(true);
    const userData = {
      isVolunteer: true,
      latitude: location.latitude,
      longitude: location.longitude,
    };
    setDocumentNonBlocking(doc(firestore, 'users', user.uid), userData, { merge: true });
    toast({
      title: 'Registration Successful!',
      description: "You're now registered as a community volunteer. Thank you!",
    });
    setIsSubmitting(false);
  };
  
  const volunteersWithDistance = useMemo(() => {
    if (!volunteers || !location) return volunteers || [];
    return volunteers
      .map(v => ({
        ...v,
        distance: v.latitude && v.longitude ? calculateDistance(location.latitude, location.longitude, v.latitude, v.longitude) : undefined,
      }))
      .sort((a, b) => {
        if (a.distance === undefined) return 1;
        if (b.distance === undefined) return -1;
        return a.distance - b.distance;
      });
  }, [volunteers, location]);

  if (!isClient || isUserLoading || isLoadingVolunteers) {
    return (
      <div className="container mx-auto max-w-2xl py-10">
        <Skeleton className="h-10 w-64 mb-4" />
        <Skeleton className="h-6 w-96 mb-8" />
        <Card>
            <CardHeader><Skeleton className="h-8 w-48" /></CardHeader>
            <CardContent><Skeleton className="h-10 w-full" /></CardContent>
        </Card>
         <div className="mt-8 space-y-4">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-2xl py-10">
      <h1 className="text-3xl font-bold font-headline">Volunteer Hub</h1>
      <p className="mt-2 text-muted-foreground">
        Join the community of local heroes. Register as a volunteer to help out and connect with others.
      </p>

      {!isRegisteredVolunteer && (
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Become a Volunteer</CardTitle>
            <CardDescription>
              Register as a volunteer to show your support for the community. Your general location will be shared with others to help coordinate efforts.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={handleRegister} disabled={isSubmitting || !location}>
              {isSubmitting ? <Loader className="mr-2 h-4 w-4 animate-spin" /> : <HandHeart className="mr-2 h-4 w-4" />}
              {location ? 'Register as a Volunteer' : 'Enable location to register'}
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="mt-10">
        <h2 className="text-2xl font-bold font-headline mb-4">Registered Volunteers ({volunteers?.length || 0})</h2>
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {volunteersWithDistance.map(volunteer => (
                <div key={volunteer.id} className="flex items-center gap-4 p-4">
                    <Avatar>
                        <AvatarImage src={volunteer.avatarUrl} alt={volunteer.name} />
                        <AvatarFallback>{volunteer.name?.charAt(0) || 'V'}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                        <p className="font-semibold">{volunteer.name}</p>
                        <p className="text-sm text-muted-foreground">{volunteer.email}</p>
                    </div>
                    {volunteer.distance !== undefined && (
                        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <MapPin className="h-4 w-4 text-primary"/>
                            <span>{volunteer.distance.toFixed(1)} km away</span>
                        </div>
                    )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
