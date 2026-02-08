'use client';

import { useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useDoc, useCollection, useFirestore, useUser } from '@/firebase';
import { doc, collection, query, where, orderBy, Timestamp } from 'firebase/firestore';
import type { User, Post, PostWithDistance } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { HandHeart, Mail, Phone, User as UserIcon, Loader } from 'lucide-react';
import PostCard from '@/components/post-card';
import { Card, CardContent } from '@/components/ui/card';

export default function UserProfilePage() {
  const params = useParams();
  const userId = params.userId as string;
  const firestore = useFirestore();
  const router = useRouter();
  const { user, isUserLoading: isAuthLoading } = useUser();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.push('/login');
    }
  }, [user, isAuthLoading, router]);

  const userDocRef = useMemo(() => {
    if (!firestore || !userId || !user) return null;
    return doc(firestore, 'users', userId);
  }, [firestore, userId, user]);
  
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<User>(userDocRef);

  const postsQuery = useMemo(() => {
    if (!firestore || !userId || !user) return null;
    return query(
        collection(firestore, 'posts'), 
        where('authorId', '==', userId),
        orderBy('timestamp', 'desc')
    );
  }, [firestore, userId, user]);
  
  const { data: posts, isLoading: arePostsLoading } = useCollection<Post>(postsQuery);

  if (isAuthLoading || isProfileLoading || arePostsLoading) {
    return (
        <div className="container mx-auto max-w-4xl py-10">
            <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
                <div className="flex flex-col items-center gap-4">
                    <Skeleton className="h-32 w-32 rounded-full" />
                    <Skeleton className="h-8 w-40" />
                    <Skeleton className="h-5 w-24" />
                </div>
                <div className="flex-1 w-full">
                    <Skeleton className="h-8 w-48 mb-6" />
                    <div className="space-y-6">
                        {[...Array(2)].map((_, i) => (
                           <div key={i} className="space-y-3 rounded-lg border p-4">
                             <Skeleton className="h-48 w-full rounded-md" />
                             <Skeleton className="h-6 w-3/4" />
                             <Skeleton className="h-4 w-full" />
                           </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
  }

  if (!userProfile) {
    return (
      <div className="container mx-auto flex max-w-lg flex-col items-center justify-center py-20 text-center">
        <UserIcon className="h-16 w-16 text-muted-foreground" />
        <h1 className="mt-4 text-2xl font-bold">User Not Found</h1>
        <p className="text-muted-foreground">We couldn't find a profile for this user. They might not have completed their profile yet.</p>
      </div>
    );
  }

  const postsWithDistance = posts?.map(p => ({ 
    ...p, 
    distance: Infinity, 
    timestamp: p.timestamp instanceof Timestamp ? p.timestamp.toDate() : new Date(p.timestamp as any)
  })) || [];

  return (
    <div className="container mx-auto max-w-4xl py-10">
      <div className="flex flex-col items-center md:items-start md:flex-row gap-8">
        {/* Profile Sidebar */}
        <Card className="w-full md:w-64 md:sticky md:top-24 text-center md:text-left shadow-lg">
            <CardContent className="p-6 flex flex-col items-center">
                <Avatar className="h-32 w-32 mb-4 border-4 border-primary shadow-md">
                    <AvatarImage src={userProfile.avatarUrl} alt={userProfile.name} />
                    <AvatarFallback className="text-4xl font-bold text-primary">{userProfile.name?.charAt(0) || 'U'}</AvatarFallback>
                </Avatar>
                <h1 className="text-2xl font-bold font-headline">{userProfile.name}</h1>
                
                {userProfile.isVolunteer && (
                    <Badge variant="secondary" className="mt-2 text-green-700 border border-green-200 bg-green-50 px-3 py-1">
                        <HandHeart className="mr-2 h-3.5 w-3.5" />
                        Community Volunteer
                    </Badge>
                )}
                
                <div className="mt-6 text-sm text-muted-foreground space-y-3 text-left w-full border-t pt-4">
                    {userProfile.email && (
                        <div className="flex items-center gap-3">
                            <Mail className="h-4 w-4 shrink-0 text-primary opacity-70"/> 
                            <span className="truncate">{userProfile.email}</span>
                        </div>
                    )}
                     {userProfile.phone && (
                        <div className="flex items-center gap-3">
                            <Phone className="h-4 w-4 shrink-0 text-primary opacity-70"/> 
                            <span>{userProfile.phone}</span>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>

        {/* Activity Feed */}
        <div className="flex-1 w-full">
          <h2 className="text-2xl font-bold font-headline mb-6">{userProfile.name}'s Activity</h2>
          {postsWithDistance.length > 0 ? (
             <div className="space-y-6">
                {postsWithDistance.map(post => (
                    <PostCard key={post.id} post={post} isGlobalFeed={true} />
                ))}
            </div>
          ) : (
             <div className="mt-12 flex flex-col items-center justify-center gap-4 rounded-lg border-2 border-dashed border-border bg-card p-12 text-center">
              <UserIcon className="h-12 w-12 text-muted-foreground opacity-20" />
              <h2 className="text-xl font-semibold">No Posts Yet</h2>
              <p className="max-w-md text-muted-foreground">
                This user hasn't shared any community updates or issues yet.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
