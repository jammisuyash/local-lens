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
  Clock,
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
  Garbage: <Trash2 className="h-3.5 w-3.5" />,
  Potholes: <Construction className="h-3.5 w-3.5" />,
  'Water Issue': <Droplets className="h-3.5 w-3.5" />,
  'Lost & Found': <Search className="h-3.5 w-3.5" />,
  Event: <CalendarDays className="h-3.5 w-3.5" />,
  News: <Newspaper className="h-3.5 w-3.5" />,
  Other: <AlertTriangle className="h-3.5 w-3.5" />,
};

const categoryColors: Record<Category, string> = {
    Garbage: 'bg-amber-100 text-amber-800 border-amber-200',
    Potholes: 'bg-orange-100 text-orange-800 border-orange-200',
    'Water Issue': 'bg-blue-100 text-blue-800 border-blue-200',
    'Lost & Found': 'bg-emerald-100 text-emerald-800 border-emerald-200',
    Event: 'bg-purple-100 text-purple-800 border-purple-200',
    News: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    Other: 'bg-slate-100 text-slate-800 border-slate-200',
};

const statusInfo = {
  open: { icon: <Circle className="h-4 w-4" />, text: 'Open', color: 'text-slate-500', bg: 'bg-slate-50' },
  in_progress: { icon: <Wrench className="h-4 w-4" />, text: 'In Progress', color: 'text-blue-600', bg: 'bg-blue-50' },
  resolved: { icon: <CheckCircle2 className="h-4 w-4" />, text: 'Resolved', color: 'text-emerald-600', bg: 'bg-emerald-50' },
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
        if (!postDoc.exists()) throw "Post does not exist!";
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
      toast({ variant: 'destructive', title: 'Error', description: 'Could not process upvote.'})
    }
  };

  const confirmVolunteer = async () => {
    if (!user || !volunteerRef || !firestore || !upvoteRef) return;
    if (!location) {
      toast({ variant: 'destructive', title: 'Location required', description: 'Enable location to volunteer.' });
      return;
    }
    const postRef = doc(firestore, 'posts', post.id);
    try {
        await runTransaction(firestore, async (transaction) => {
            const postDoc = await transaction.get(postRef);
            const userUpvotedDoc = await transaction.get(upvoteRef);
            if (!postDoc.exists()) throw "Post does not exist!";
            const data = postDoc.data();
            const currentVolunteers = data.volunteers || 0;
            const currentUpvotes = data.upvotes || 0;

            if (isVolunteered) {
                transaction.delete(volunteerRef);
                const newVolunteerCount = Math.max(0, currentVolunteers - 1);
                transaction.update(postRef, { 
                    volunteers: newVolunteerCount,
                    status: newVolunteerCount > 0 ? 'in_progress' : 'open',
                });
            } else {
                transaction.set(volunteerRef, { id: user.uid, userId: user.uid, postId: post.id, latitude: location.latitude, longitude: location.longitude });
                transaction.update(postRef, { 
                    volunteers: currentVolunteers + 1,
                    status: 'in_progress',
                });
                if (userUpvotedDoc.exists()) {
                    transaction.delete(upvoteRef);
                    transaction.update(postRef, { upvotes: Math.max(0, currentUpvotes - 1) });
                }
                toast({ title: "Hero registered!", description: "Thank you for volunteering." });
            }
        });
    } catch (e) {
        toast({ variant: 'destructive', title: 'Error', description: 'Request failed.'})
    }
    setIsVolunteerDialogOpen(false);
  };

  const handleMarkAsResolved = async () => {
    if (!user || !firestore || !resolvedImageFile || !resolvedImagePreview) return;
    setIsSubmittingResolution(true);
    const { isResolved, reason } = await verifyResolution({
      title: post.title,
      description: post.description,
      originalImage: post.imageUrl,
      resolvedImage: resolvedImagePreview,
    });
    if (!isResolved) {
      toast({
        variant: "destructive",
        title: "Not verified",
        description: reason,
      });
      setIsSubmittingResolution(false);
      return;
    }
    const randomImage = PlaceHolderImages[Math.floor(Math.random() * PlaceHolderImages.length)];
    const postRef = doc(firestore, 'posts', post.id);
    updateDocumentNonBlocking(postRef, {
        status: 'resolved',
        resolvedImageUrl: randomImage.imageUrl,
        resolvedBy: user.uid,
        resolvedTimestamp: serverTimestamp(),
    });
    toast({ title: 'Issue Resolved!', description: 'Great job, hero!' });
    setIsSubmittingResolution(false);
    setIsResolveDialogOpen(false);
  }

  const currentStatus = statusInfo[post.status || 'open'];
  const canMarkAsResolved = user && (isVolunteered || user.uid === post.authorId) && post.status === 'in_progress';

  return (
    <>
      <Card className={cn(
        "group flex flex-col overflow-hidden transition-all duration-300 border-none shadow-md hover:shadow-xl",
        post.urgency === 'high' && post.status !== 'resolved' ? 'ring-2 ring-destructive/20 ring-offset-2' : ''
      )}>
        <CardHeader className="flex flex-row items-center gap-3 p-4 space-y-0">
          <Link href={`/profile/${post.authorId}`} className="shrink-0 transition-transform hover:scale-105">
            <Avatar className="h-10 w-10 border-2 border-background shadow-sm">
              <AvatarImage src={author?.avatarUrl} />
              <AvatarFallback className="bg-primary/10 text-primary font-bold">{author?.name?.charAt(0) || 'U'}</AvatarFallback>
            </Avatar>
          </Link>
          <div className="flex-1 min-w-0">
            <Link href={`/profile/${post.authorId}`} className="hover:underline">
              <p className="text-sm font-semibold truncate">{author?.name || 'Community Member'}</p>
            </Link>
            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Clock className="h-3 w-3" />
              {post.timestamp ? formatDistanceToNow(post.timestamp, { addSuffix: true }) : 'Just now'}
            </div>
          </div>
          <Badge variant="outline" className={cn("flex items-center gap-1.5 text-[10px] h-6 px-2 font-bold uppercase tracking-wider border-none", categoryColors[post.category])}>
              {categoryIcons[post.category]}
              {post.category}
          </Badge>
        </CardHeader>
        
        <div className="relative aspect-[16/9] w-full overflow-hidden">
          {post.status === 'resolved' && post.resolvedImageUrl ? (
            <ReactCompareSlider
              itemOne={<ReactCompareSliderImage src={post.imageUrl} alt="Before" className="object-cover" />}
              itemTwo={<ReactCompareSliderImage src={post.resolvedImageUrl} alt="After" className="object-cover" />}
              className="w-full h-full"
            />
          ) : (
            <Image
              src={post.imageUrl}
              alt={post.title}
              fill
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          )}
          
          <div className="absolute top-3 left-3 flex flex-col gap-2">
            {post.urgency === 'high' && post.status !== 'resolved' && (
              <Badge className="bg-destructive text-destructive-foreground animate-pulse border-none shadow-lg px-2 py-0.5 text-[10px] font-bold uppercase">
                Critical
              </Badge>
            )}
            <Badge className={cn("border-none shadow-lg px-2 py-0.5 text-[10px] font-bold uppercase", currentStatus.bg, currentStatus.color)}>
              {currentStatus.text}
            </Badge>
          </div>
        </div>

        <CardContent className="p-4 space-y-2">
          <CardTitle className="text-xl font-bold font-headline leading-tight group-hover:text-primary transition-colors">
            {post.title}
          </CardTitle>
          <CardDescription className="text-sm line-clamp-2 leading-relaxed">
            {post.description}
          </CardDescription>
        </CardContent>

        <CardFooter className="flex flex-col items-start gap-4 p-4 pt-0">
          <div className="flex w-full items-center justify-between text-[11px] font-medium text-muted-foreground border-t pt-4">
              <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1">
                      <ThumbsUp className="h-3 w-3" />
                      <span>{post.upvotes} upvotes</span>
                  </div>
                  <div className="flex items-center gap-1">
                      <HandHeart className="h-3 w-3" />
                      <span>{post.volunteers} volunteers</span>
                  </div>
              </div>
              <div className="flex items-center gap-1 bg-secondary/50 px-2 py-1 rounded-full">
                  {isGlobalFeed ? <Globe className="h-3 w-3 text-primary/70" /> : <MapPin className="h-3 w-3 text-primary/70" />}
                  <span>{isGlobalFeed ? 'Global' : `${post.distance.toFixed(1)} km`}</span>
              </div>
          </div>

          <div className="flex flex-col w-full gap-2">
            {post.status !== 'resolved' && (
              <div className="grid grid-cols-2 gap-2">
                <Button 
                  size="sm" 
                  variant={isUpvoted ? "default" : "secondary"} 
                  onClick={handleUpvote} 
                  disabled={!user || isVolunteered}
                  className="rounded-full shadow-sm"
                >
                  <ThumbsUp className={cn("mr-2 h-4 w-4", isUpvoted && "fill-current")} />
                  {isUpvoted ? 'Upvoted' : 'Upvote'}
                </Button>
                <Button 
                  size="sm" 
                  variant={isVolunteered ? "default" : "secondary"} 
                  onClick={() => setIsVolunteerDialogOpen(true)} 
                  disabled={!user}
                  className={cn("rounded-full shadow-sm", isVolunteered ? "bg-emerald-600 hover:bg-emerald-700" : "")}
                >
                  <HandHeart className="mr-2 h-4 w-4" />
                  {isVolunteered ? 'Volunteered' : 'I can help'}
                </Button>
              </div>
            )}

            {canMarkAsResolved && (
              <Button 
                variant="default" 
                className="w-full bg-emerald-600 text-white hover:bg-emerald-700 rounded-full shadow-lg"
                onClick={() => setIsResolveDialogOpen(true)}
              >
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Mark as Resolved
              </Button>
            )}
            
            {post.status === 'resolved' && resolver && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-emerald-50 border border-emerald-100 w-full">
                <Avatar className="h-6 w-6">
                   <AvatarImage src={resolver.avatarUrl} />
                   <AvatarFallback className="text-[10px] font-bold">{resolver.name?.charAt(0)}</AvatarFallback>
                </Avatar>
                <p className="text-[11px] text-emerald-800 font-medium">
                  Resolved by <Link href={`/profile/${resolver.id}`} className="font-bold underline">@{resolver.name}</Link>
                </p>
              </div>
            )}
          </div>
        </CardFooter>
      </Card>
      
      <Dialog open={isVolunteerDialogOpen} onOpenChange={setIsVolunteerDialogOpen}>
          <DialogContent className="sm:max-w-md">
              <DialogHeader>
                  <DialogTitle>{isVolunteered ? "Withdraw Assistance?" : "Lend a Hand?"}</DialogTitle>
                   <DialogDescription>
                      {isVolunteered 
                          ? "We appreciate your intention, but are you sure you need to step back?"
                          : "Join the community efforts to resolve this issue. Your location will be shared with the team."
                      }
                  </DialogDescription>
              </DialogHeader>
              <DialogFooter className="gap-2 sm:gap-0">
                  <DialogClose asChild>
                      <Button variant="ghost">Cancel</Button>
                  </DialogClose>
                  <Button onClick={confirmVolunteer} variant={isVolunteered ? "destructive" : "default"}>
                      {isVolunteered ? "Yes, Withdraw" : "Let's Do It!"}
                  </Button>
              </DialogFooter>
          </DialogContent>
      </Dialog>

      <Dialog open={isResolveDialogOpen} onOpenChange={setIsResolveDialogOpen}>
        <DialogContent className="sm:max-w-md">
            <DialogHeader>
                <DialogTitle>Mission Accomplished?</DialogTitle>
                <DialogDescription>
                    Great job! Upload a clear photo of the fix. Our AI will verify the resolution and credit your profile.
                </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
                <div className="grid w-full items-center gap-1.5">
                    <Label htmlFor="picture">Resolution Evidence</Label>
                    <div className="flex flex-col gap-4">
                        <label className="flex h-32 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-primary/20 bg-primary/5 hover:bg-primary/10 transition-colors">
                            {resolvedImagePreview ? (
                                <Image src={resolvedImagePreview} alt="Preview" fill className="object-cover rounded-xl" />
                            ) : (
                                <>
                                    <Upload className="h-8 w-8 text-primary/50" />
                                    <span className="text-xs font-medium text-muted-foreground text-center px-4">Drag and drop or click to upload a photo of the fix</span>
                                </>
                            )}
                            <Input id="picture" type="file" className="sr-only" accept="image/*" onChange={handleFileChange} />
                        </label>
                    </div>
                </div>
            </div>
            <DialogFooter>
                <DialogClose asChild>
                    <Button variant="ghost">Back</Button>
                </DialogClose>
                <Button onClick={handleMarkAsResolved} disabled={!resolvedImageFile || isSubmittingResolution} className="bg-emerald-600 hover:bg-emerald-700">
                    {isSubmittingResolution ? <Loader className="mr-2 h-4 w-4 animate-spin" /> : <FileCheck className="mr-2 h-4 w-4" />}
                    Verify Resolution
                </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}