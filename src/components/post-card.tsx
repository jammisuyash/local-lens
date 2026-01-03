'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ThumbsUp,
  HandHeart,
  MapPin,
  Trash2,
  Construction,
  Droplets,
  Search,
  CalendarDays,
  Newspaper,
  AlertTriangle,
  Globe,
  CheckCircle2,
  Wrench,
  Circle,
} from 'lucide-react';
import type { PostWithDistance, Category } from '@/lib/types';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useUser, useFirestore, useDoc, useMemoFirebase, errorEmitter, FirestorePermissionError, updateDocumentNonBlocking } from '@/firebase';
import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { useLocation } from '@/hooks/use-location';

interface PostCardProps {
  post: PostWithDistance;
  isGlobalFeed?: boolean;
}

const categoryIcons: Record<Category, React.ReactNode> = {
  Garbage: <Trash2 className="h-4 w-4" />,
  Potholes: <Construction className="h-4 w-4" />,
  'Water Issue': <Droplets className="h-4 w-4" />,
  'Lost & Found': <Search className="h-4 w-4" />,
  Event: <CalendarDays className="h-4 w-4" />,
  News: <Newspaper className="h-4 w-4" />,
  Other: <AlertTriangle className="h-4 w-4" />,
};

const categoryColors: Record<Category, string> = {
    Garbage: 'bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-900/50 dark:text-yellow-300 dark:border-yellow-700',
    Potholes: 'bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-900/50 dark:text-orange-300 dark:border-orange-700',
    'Water Issue': 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/50 dark:text-blue-300 dark:border-blue-700',
    'Lost & Found': 'bg-green-100 text-green-800 border-green-300 dark:bg-green-900/50 dark:text-green-300 dark:border-green-700',
    Event: 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-900/50 dark:text-purple-300 dark:border-purple-700',
    News: 'bg-indigo-100 text-indigo-800 border-indigo-300 dark:bg-indigo-900/50 dark:text-indigo-300 dark:border-indigo-700',
    Other: 'bg-gray-100 text-gray-800 border-gray-300 dark:bg-gray-700/50 dark:text-gray-300 dark:border-gray-600',
};

const statusInfo = {
  open: { icon: <Circle className="h-4 w-4" />, text: 'Open', color: 'text-gray-500' },
  in_progress: { icon: <Wrench className="h-4 w-4" />, text: 'In Progress', color: 'text-blue-500 animate-pulse' },
  resolved: { icon: <CheckCircle2 className="h-4 w-4" />, text: 'Resolved', color: 'text-green-500' },
};


export default function PostCard({ post, isGlobalFeed }: PostCardProps) {
  const { toast } = useToast();
  const { user } = useUser();
  const firestore = useFirestore();
  const { location } = useLocation();

  const authorRef = useMemoFirebase(() => {
    if (!firestore || !post.authorId) return null;
    return doc(firestore, 'users', post.authorId);
  }, [firestore, post.authorId]);
  
  const { data: author } = useDoc(authorRef);
  
  const upvoteRef = useMemoFirebase(() => user && firestore ? doc(firestore, 'posts', post.id, 'upvotes', user.uid) : null, [firestore, post.id, user]);
  const { data: upvote } = useDoc(upvoteRef);
  
  const volunteerRef = useMemoFirebase(() => user && firestore ? doc(firestore, 'posts', post.id, 'volunteers', user.uid) : null, [firestore, post.id, user]);
  const { data: volunteer } = useDoc(volunteerRef);

  const isUpvoted = !!upvote;
  const isVolunteered = !!volunteer;

  const handleUpvote = async () => {
    if (!user || !upvoteRef || !firestore) return;
    
    runTransaction(firestore, async (transaction) => {
        const postRef = doc(firestore, 'posts', post.id);
        const postDoc = await transaction.get(postRef);

        if (!postDoc.exists()) {
            throw "Post does not exist!";
        }

        const newUpvoteCount = postDoc.data().upvotes + (isUpvoted ? -1 : 1);
        transaction.update(postRef, { upvotes: newUpvoteCount });

        if (isUpvoted) {
            transaction.delete(upvoteRef);
        } else {
            const upvoteData = { userId: user.uid, postId: post.id, timestamp: serverTimestamp() };
            transaction.set(upvoteRef, upvoteData);
            if(isVolunteered && volunteerRef) {
                transaction.delete(volunteerRef);
                const newVolunteerCount = postDoc.data().volunteers - 1;
                transaction.update(postRef, { volunteers: newVolunteerCount });
            }
        }
    }).catch((error) => {
        const upvoteData = { userId: user.uid, postId: post.id, timestamp: serverTimestamp() };
        errorEmitter.emit(
            'permission-error',
            new FirestorePermissionError({
                path: upvoteRef.path,
                operation: isUpvoted ? 'delete' : 'create',
                requestResourceData: isUpvoted ? undefined : upvoteData,
            })
        )
    });
  };

  const handleVolunteer = async () => {
    if (!user || !volunteerRef || !firestore) return;
    if (!location) {
      toast({
        variant: 'destructive',
        title: 'Location not found',
        description: 'We could not determine your location. Please enable location services.',
      });
      return;
    }
    
    const volunteerData = { 
      userId: user.uid, 
      postId: post.id,
      latitude: location.latitude,
      longitude: location.longitude,
    };

    runTransaction(firestore, async (transaction) => {
        const postRef = doc(firestore, 'posts', post.id);
        const postDoc = await transaction.get(postRef);

        if (!postDoc.exists()) {
            throw "Post does not exist!";
        }

        const newVolunteerCount = postDoc.data().volunteers + (isVolunteered ? -1 : 1);
        let postUpdates: any = { volunteers: newVolunteerCount };

        if (!isVolunteered && newVolunteerCount === 1) {
            postUpdates.status = 'in_progress';
        } else if (isVolunteered && newVolunteerCount === 0) {
            postUpdates.status = 'open';
        }
        
        transaction.update(postRef, postUpdates);

        if (isVolunteered) {
            transaction.delete(volunteerRef);
        } else {
            transaction.set(volunteerRef, volunteerData);
             if(isUpvoted && upvoteRef) {
                transaction.delete(upvoteRef);
                const newUpvoteCount = postDoc.data().upvotes - 1;
                transaction.update(postRef, { upvotes: newUpvoteCount });
            }
            toast({
                title: "Thank you for volunteering!",
                description: "Your help makes the community better.",
            });
        }
    }).catch((error) => {
        errorEmitter.emit(
            'permission-error',
            new FirestorePermissionError({
                path: volunteerRef.path,
                operation: isVolunteered ? 'delete' : 'create',
                requestResourceData: isVolunteered ? undefined : volunteerData,
            })
        )
    });
  };

  const handleMarkAsResolved = () => {
    if (!user || !firestore || user.uid !== post.authorId) return;

    const postRef = doc(firestore, 'posts', post.id);
    updateDocumentNonBlocking(postRef, { status: 'resolved' });

    toast({
        title: 'Post Resolved!',
        description: 'Thank you for updating the community.',
    });
  }

  const urgencyClass = post.urgency === 'high' ? 'border-destructive border-2 animate-pulse-border' : '';
  const currentStatus = statusInfo[post.status || 'open'];

  return (
    <Card className={cn("flex flex-col overflow-hidden shadow-md transition-shadow hover:shadow-xl", urgencyClass, post.status === 'resolved' && 'opacity-60 bg-muted/30')}>
      <CardHeader className="flex flex-row items-center gap-4 p-4">
        <Avatar>
          <AvatarImage src={author?.avatarUrl} alt={author?.name} />
          <AvatarFallback>{author?.name?.charAt(0) || 'U'}</AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <p className="font-semibold">{author?.name || 'Anonymous'}</p>
          <p className="text-xs text-muted-foreground">
            {post.timestamp ? formatDistanceToNow(post.timestamp, { addSuffix: true }) : 'Just now'}
          </p>
        </div>
        <Badge variant="outline" className={cn("flex items-center gap-2", categoryColors[post.category])}>
            {categoryIcons[post.category]}
            {post.category}
        </Badge>
      </CardHeader>
      <div className="relative h-48 w-full">
        <Image
          src={post.imageUrl}
          alt={post.title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className={cn("object-cover", post.status === 'resolved' && 'grayscale')}
        />
      </div>
      <CardContent className="flex-1 p-4">
        <CardTitle className="mb-2 text-lg font-bold font-headline">{post.title}</CardTitle>
        <CardDescription>{post.description}</CardDescription>
      </CardContent>
      <CardFooter className="flex flex-col items-start gap-4 bg-muted/50 p-4">
        <div className="flex w-full items-center justify-between text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
                <div className={cn("flex items-center gap-1.5", currentStatus.color)}>
                    {currentStatus.icon}
                    <span className="font-semibold">{currentStatus.text}</span>
                </div>
            </div>
            <div className="flex items-center gap-1">
                {isGlobalFeed ? (
                    <>
                        <Globe className="h-4 w-4 text-primary" />
                        <span>Global</span>
                    </>
                ) : (
                    <>
                        <MapPin className="h-4 w-4 text-primary" />
                        <span>{post.distance.toFixed(1)} km away</span>
                    </>
                )}
            </div>
        </div>

        {post.status !== 'resolved' && (
          <div className="grid w-full grid-cols-2 gap-2">
            <Button variant={isUpvoted ? "default" : "outline"} onClick={handleUpvote} disabled={!user}>
              <ThumbsUp className="mr-2 h-4 w-4" />
              Upvote ({post.upvotes})
            </Button>
            <Button variant={isVolunteered ? "secondary" : "outline"} className={isVolunteered ? 'bg-accent text-accent-foreground hover:bg-accent/90' : ''} onClick={handleVolunteer} disabled={!user}>
              <HandHeart className="mr-2 h-4 w-4" />
              I can help ({post.volunteers})
            </Button>
          </div>
        )}

        {user && user.uid === post.authorId && post.status === 'in_progress' && (
            <Button variant="gooey" className="w-full bg-green-500 text-white hover:bg-green-600" onClick={handleMarkAsResolved}>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Mark as Resolved
            </Button>
        )}
      </CardFooter>
    </Card>
  );
}
