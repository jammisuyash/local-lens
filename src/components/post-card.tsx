'use client';

import { useState, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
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
  Upload,
  FileCheck,
  Loader,
} from 'lucide-react';
import type { PostWithDistance, Category, User } from '@/lib/types';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useUser, useFirestore, useDoc, updateDocumentNonBlocking } from '@/firebase';
import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { useLocation } from '@/hooks/use-location';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import {
  ReactCompareSlider,
  ReactCompareSliderImage,
} from 'react-compare-slider';
import { verifyResolution } from '@/ai/ai-resolution-verification';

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
    Garbage: 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/50 dark:text-yellow-300 dark:border-yellow-800',
    Potholes: 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/50 dark:text-orange-300 dark:border-orange-800',
    'Water Issue': 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/50 dark:text-blue-300 dark:border-blue-800',
    'Lost & Found': 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/50 dark:text-green-300 dark:border-green-800',
    Event: 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/50 dark:text-purple-300 dark:border-purple-800',
    News: 'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/50 dark:text-indigo-300 dark:border-indigo-800',
    Other: 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-700/50 dark:text-gray-300 dark:border-gray-800',
};

const statusInfo = {
  open: { icon: <Circle className="h-4 w-4" />, text: 'Open', color: 'text-muted-foreground' },
  in_progress: { icon: <Wrench className="h-4 w-4" />, text: 'In Progress', color: 'text-blue-500 animate-pulse' },
  resolved: { icon: <CheckCircle2 className="h-4 w-4" />, text: 'Resolved', color: 'text-green-500' },
};


export default function PostCard({ post, isGlobalFeed }: PostCardProps) {
  const { toast } = useToast();
  const { user } = useUser();
  const firestore = useFirestore();
  const { location } = useLocation();
  const [isResolveDialogOpen, setIsResolveDialogOpen] = useState(false);
  const [isVolunteerDialogOpen, setIsVolunteerDialogOpen] = useState(false);
  const [resolvedImageFile, setResolvedImageFile] = useState<File | null>(null);
  const [resolvedImagePreview, setResolvedImagePreview] = useState<string | null>(null);
  const [isSubmittingResolution, setIsSubmittingResolution] = useState(false);

  const authorRef = useMemo(() => {
    if (!firestore || !post.authorId) return null;
    return doc(firestore, 'users', post.authorId);
  }, [firestore, post.authorId]);
  
  const { data: author } = useDoc<User>(authorRef);

  const userProfileRef = useMemo(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);
  const { data: userProfile } = useDoc<User>(userProfileRef);

  const resolverRef = useMemo(() => {
    if (!firestore || !post.resolvedBy) return null;
    return doc(firestore, 'users', post.resolvedBy);
  }, [firestore, post.resolvedBy]);

  const { data: resolver } = useDoc<User>(resolverRef);
  
  const upvoteRef = useMemo(() => user && firestore ? doc(firestore, 'posts', post.id, 'upvotes', user.uid) : null, [firestore, post.id, user]);
  const { data: upvote } = useDoc(upvoteRef);
  
  const volunteerRef = useMemo(() => user && firestore ? doc(firestore, 'posts', post.id, 'volunteers', user.uid) : null, [firestore, post.id, user]);
  const { data: volunteer } = useDoc(volunteerRef);

  const isUpvoted = !!upvote;
  const isVolunteered = !!volunteer;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setResolvedImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setResolvedImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpvote = async () => {
    if (!user || !upvoteRef || !firestore) return;

    const postRef = doc(firestore, 'posts', post.id);

    try {
      await runTransaction(firestore, async (transaction) => {
        const postDoc = await transaction.get(postRef);
        if (!postDoc.exists()) {
            throw "Post does not exist!";
        }

        const currentUpvotes = postDoc.data().upvotes || 0;

        if (isUpvoted) {
            transaction.delete(upvoteRef);
            transaction.update(postRef, { upvotes: Math.max(0, currentUpvotes - 1) });
        } else {
            transaction.set(upvoteRef, { userId: user.uid, postId: post.id, timestamp: serverTimestamp() });
            transaction.update(postRef, { upvotes: currentUpvotes + 1 });
        }
      });
    } catch(e) {
      console.error("Upvote transaction failed: ", e);
      toast({ variant: 'destructive', title: 'Error', description: 'Could not process your upvote.'})
    }
  };

  const confirmVolunteer = async () => {
    if (!user || !volunteerRef || !firestore || !upvoteRef) return;
    if (!location) {
      toast({
        variant: 'destructive',
        title: 'Location not found',
        description: 'We could not determine your location. Please enable location services.',
      });
      return;
    }
    
    const postRef = doc(firestore, 'posts', post.id);

    try {
        await runTransaction(firestore, async (transaction) => {
            // --- ALL READS MUST GO FIRST ---
            const postDoc = await transaction.get(postRef);
            const userUpvotedDoc = await transaction.get(upvoteRef);
            
            if (!postDoc.exists()) {
                throw "Post does not exist!";
            }
            
            const data = postDoc.data();
            const currentVolunteers = data.volunteers || 0;
            const currentUpvotes = data.upvotes || 0;

            // --- ALL WRITES MUST GO AFTER READS ---
            if (isVolunteered) {
                // User is un-volunteering
                transaction.delete(volunteerRef);
                const newVolunteerCount = Math.max(0, currentVolunteers - 1);
                transaction.update(postRef, { 
                    volunteers: newVolunteerCount,
                    status: newVolunteerCount > 0 ? 'in_progress' : 'open',
                });
            } else {
                // User is volunteering
                transaction.set(volunteerRef, { id: user.uid, userId: user.uid, postId: post.id, latitude: location.latitude, longitude: location.longitude });
                transaction.update(postRef, { 
                    volunteers: currentVolunteers + 1,
                    status: 'in_progress',
                });
                
                // If user had upvoted, remove upvote since volunteering is a stronger engagement
                if (userUpvotedDoc.exists()) {
                    transaction.delete(upvoteRef);
                    transaction.update(postRef, { upvotes: Math.max(0, currentUpvotes - 1) });
                }
                
                toast({
                    title: "Thank you for volunteering!",
                    description: "Your help makes the community better.",
                });
            }
        });
    } catch (e) {
        console.error("Volunteer transaction failed: ", e);
        toast({ variant: 'destructive', title: 'Error', description: 'Could not process your request.'})
    }
    setIsVolunteerDialogOpen(false);
  };

  const handleMarkAsResolved = async () => {
    if (!user || !firestore || !resolvedImageFile || !resolvedImagePreview) return;

    setIsSubmittingResolution(true);

    // AI Verification Step
    const { isResolved, reason } = await verifyResolution({
      title: post.title,
      description: post.description,
      originalImage: post.imageUrl,
      resolvedImage: resolvedImagePreview,
    });

    if (!isResolved) {
      toast({
        variant: "destructive",
        title: "Resolution Not Verified",
        description: `AI Verification Failed: "${reason}". Please upload a clearer photo of the resolved issue.`,
        duration: 7000,
      });
      setIsSubmittingResolution(false);
      return;
    }
    
    // In a real app, you would upload the image to Firebase Storage and get the URL.
    // For this prototype, we'll use a random placeholder image.
    const randomImage = PlaceHolderImages[Math.floor(Math.random() * PlaceHolderImages.length)];

    const postRef = doc(firestore, 'posts', post.id);
    const resolutionData = {
        status: 'resolved' as const,
        resolvedImageUrl: randomImage.imageUrl, // This would be the uploaded image URL
        resolvedBy: user.uid,
        resolvedTimestamp: serverTimestamp(),
    };

    updateDocumentNonBlocking(postRef, resolutionData);

    toast({
        title: 'Resolution Verified!',
        description: 'Thank you for updating the community!',
    });
    
    setIsSubmittingResolution(false);
    setIsResolveDialogOpen(false);
    setResolvedImageFile(null);
    setResolvedImagePreview(null);
  }

  const urgencyClass = post.urgency === 'high' && post.status !== 'resolved' ? 'border-destructive/90 animate-pulse-border' : '';
  const currentStatus = statusInfo[post.status || 'open'];
  const canMarkAsResolved = user && (isVolunteered || user.uid === post.authorId) && post.status === 'in_progress';

  return (
    <>
      <Card className={cn("flex flex-col overflow-hidden transition-shadow duration-300 ease-in-out hover:shadow-xl", urgencyClass, post.status === 'resolved' ? 'bg-muted/50' : 'bg-card')}>
        <CardHeader className="flex flex-row items-center gap-4 p-4">
          <Link href={`/profile/${post.authorId}`} className="flex-shrink-0">
            <Avatar className="h-11 w-11 border">
              <AvatarImage src={author?.avatarUrl} alt={author?.name} />
              <AvatarFallback>{author?.name?.charAt(0) || 'U'}</AvatarFallback>
            </Avatar>
          </Link>
          <div className="flex-1">
            <Link href={`/profile/${post.authorId}`} className="hover:underline">
              <p className="font-semibold">{author?.name || 'Anonymous'}</p>
            </Link>
            <p className="text-xs text-muted-foreground">
              {post.timestamp ? formatDistanceToNow(post.timestamp, { addSuffix: true }) : 'Just now'}
            </p>
          </div>
          <Badge variant="outline" className={cn("flex items-center gap-2 text-xs", categoryColors[post.category])}>
              {categoryIcons[post.category]}
              {post.category}
          </Badge>
        </CardHeader>
        
        {post.status === 'resolved' && post.resolvedImageUrl ? (
            <div className="aspect-video w-full">
              <ReactCompareSlider
                itemOne={<ReactCompareSliderImage src={post.imageUrl} alt="Before" className="object-cover" />}
                itemTwo={<ReactCompareSliderImage src={post.resolvedImageUrl} alt="After" className="object-cover" />}
                className="w-full h-full"
              />
            </div>
        ) : (
          <div className="relative h-56 w-full">
              <Image
              src={post.imageUrl}
              alt={post.title}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover"
              />
          </div>
        )}


        <CardContent className="flex-1 p-4 pb-2">
          <CardTitle className="mb-2 text-lg font-bold font-headline">{post.title}</CardTitle>
          <CardDescription className="text-sm">{post.description}</CardDescription>
        </CardContent>
        <CardFooter className="flex flex-col items-start gap-4 p-4 pt-2">
          <div className="flex w-full items-center justify-between text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                  <div className={cn("flex items-center gap-1.5", currentStatus.color)}>
                      {currentStatus.icon}
                      <span className="font-semibold">{currentStatus.text}</span>
                      {post.status === 'resolved' && resolver && (
                         <span className='ml-1'>(by <Link href={`/profile/${resolver.id}`} className="hover:underline font-medium">{resolver.name}</Link>)</span>
                      )}
                  </div>
              </div>
              <div className="flex items-center gap-1.5">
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
              <Button size="sm" variant={isUpvoted ? "default" : "outline"} onClick={handleUpvote} disabled={!user || isVolunteered}>
                <ThumbsUp className="mr-2 h-4 w-4" />
                Upvote ({post.upvotes})
              </Button>
              <Button size="sm" variant={isVolunteered ? "secondary" : "outline"} className={isVolunteered ? 'bg-accent text-accent-foreground hover:bg-accent/90' : ''} onClick={() => setIsVolunteerDialogOpen(true)} disabled={!user}>
                <HandHeart className="mr-2 h-4 w-4" />
                {isVolunteered ? 'Un-volunteer' : 'I can help'} ({post.volunteers})
              </Button>
            </div>
          )}

          {canMarkAsResolved && (
              <Button variant="default" className="w-full bg-green-600 text-white hover:bg-green-700" onClick={() => setIsResolveDialogOpen(true)}>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Mark as Resolved
              </Button>
          )}
        </CardFooter>
      </Card>
      
      {/* Volunteer Confirmation Dialog */}
      <Dialog open={isVolunteerDialogOpen} onOpenChange={setIsVolunteerDialogOpen}>
          <DialogContent>
              <DialogHeader>
                  <DialogTitle>{isVolunteered ? "Confirm Withdrawal" : "Confirm You Can Help"}</DialogTitle>
                   <DialogDescription>
                      {isVolunteered 
                          ? "Are you sure you want to withdraw your help for this issue?"
                          : `You are about to volunteer for "${post.title}". Please confirm.`
                      }
                  </DialogDescription>
              </DialogHeader>

              {!isVolunteered && userProfile && (
                <div className="flex items-center gap-4 rounded-lg border bg-muted/50 p-4 my-4">
                    <Avatar className="h-16 w-16">
                        <AvatarImage src={userProfile.avatarUrl} alt={userProfile.name} />
                        <AvatarFallback>{userProfile.name?.charAt(0) || 'U'}</AvatarFallback>
                    </Avatar>
                    <div>
                        <p className="font-semibold text-lg">{userProfile.name}</p>
                        <p className="text-sm text-muted-foreground">{userProfile.email}</p>
                    </div>
                </div>
              )}

              <DialogFooter>
                  <DialogClose asChild>
                      <Button variant="outline">Cancel</Button>
                  </DialogClose>
                  <Button onClick={confirmVolunteer}>
                      {isVolunteered ? "Yes, Withdraw Help" : "Confirm & Volunteer"}
                  </Button>
              </DialogFooter>
          </DialogContent>
      </Dialog>


      {/* Resolve Issue Dialog */}
      <Dialog open={isResolveDialogOpen} onOpenChange={setIsResolveDialogOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Mark Issue as Resolved</DialogTitle>
                <DialogDescription>
                    Thank you! Upload a photo of the resolved issue. Our AI will verify if the problem is fixed.
                </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
                <div className="grid w-full max-w-sm items-center gap-1.5">
                    <Label htmlFor="picture">Resolution Picture</Label>
                    <div className="flex items-center gap-4">
                        <label className="flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background hover:bg-accent hover:text-accent-foreground">
                            <Upload className="h-4 w-4" />
                            <span>{resolvedImageFile ? 'Change file' : 'Upload photo'}</span>
                            <Input id="picture" type="file" className="sr-only" accept="image/*" onChange={handleFileChange} />
                        </label>
                         {resolvedImageFile && (
                          <div className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
                            <FileCheck className="h-5 w-5 shrink-0 text-green-500" />
                            <span className="truncate">{resolvedImageFile.name}</span>
                          </div>
                        )}
                    </div>
                </div>
                {resolvedImagePreview && (
                    <div className="mt-4">
                        <p className="text-sm font-medium mb-2">Image Preview:</p>
                        <Image src={resolvedImagePreview} alt="Preview of resolved issue" width={400} height={300} className="rounded-md object-cover"/>
                    </div>
                )}
            </div>
            <DialogFooter>
                <DialogClose asChild>
                    <Button variant="outline">Cancel</Button>
                </DialogClose>
                <Button onClick={handleMarkAsResolved} disabled={!resolvedImageFile || isSubmittingResolution}>
                    {isSubmittingResolution && <Loader className="mr-2 h-4 w-4 animate-spin" />}
                    Submit for Verification
                </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
