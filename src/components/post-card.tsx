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
  ChevronRight,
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
    Garbage: 'bg-amber-50 text-amber-700 border-amber-100',
    Potholes: 'bg-orange-50 text-orange-700 border-orange-100',
    'Water Issue': 'bg-blue-50 text-blue-700 border-blue-100',
    'Lost & Found': 'bg-emerald-50 text-emerald-700 border-emerald-100',
    Event: 'bg-purple-50 text-purple-700 border-purple-100',
    News: 'bg-indigo-50 text-indigo-700 border-indigo-100',
    Other: 'bg-slate-50 text-slate-700 border-slate-100',
};

const statusInfo = {
  open: { icon: <Circle className="h-3 w-3" />, text: 'Open', color: 'text-slate-500', bg: 'bg-slate-100' },
  in_progress: { icon: <Wrench className="h-3 w-3" />, text: 'Working', color: 'text-blue-600', bg: 'bg-blue-100' },
  resolved: { icon: <CheckCircle2 className="h-3 w-3" />, text: 'Fixed', color: 'text-emerald-600', bg: 'bg-emerald-100' },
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
    if (!user || !volunteerRef || !firestore) return;
    if (!location) {
      toast({ variant: 'destructive', title: 'Location required', description: 'Enable location to volunteer.' });
      return;
    }
    const postRef = doc(firestore, 'posts', post.id);
    try {
        await runTransaction(firestore, async (transaction) => {
            const postDoc = await transaction.get(postRef);
            if (!postDoc.exists()) throw "Post does not exist!";
            const data = postDoc.data();
            const currentVolunteers = data.volunteers || 0;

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
        title: "Verification Failed",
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
    toast({ title: 'Issue Resolved!', description: 'Great job! Your contribution has been verified by AI.' });
    setIsSubmittingResolution(false);
    setIsResolveDialogOpen(false);
  }

  const currentStatus = statusInfo[post.status || 'open'];
  const canMarkAsResolved = user && (isVolunteered || user.uid === post.authorId) && post.status === 'in_progress';

  return (
    <>
      <Card className={cn(
        "social-card group overflow-hidden",
        post.urgency === 'high' && post.status !== 'resolved' ? 'ring-2 ring-destructive/10' : ''
      )}>
        <CardHeader className="flex flex-row items-center gap-4 p-5 space-y-0">
          <Link href={`/profile/${post.authorId}`} className="shrink-0 transition-transform active:scale-95">
            <Avatar className="h-11 w-11 border-2 border-white shadow-sm">
              <AvatarImage src={author?.avatarUrl} />
              <AvatarFallback className="bg-primary/5 text-primary font-bold">{author?.name?.charAt(0) || 'U'}</AvatarFallback>
            </Avatar>
          </Link>
          <div className="flex-1 min-w-0">
            <Link href={`/profile/${post.authorId}`} className="group/author flex items-center gap-1">
              <span className="text-sm font-bold tracking-tight text-slate-900 truncate group-hover/author:text-primary transition-colors">
                {author?.name || 'Community Member'}
              </span>
              <ChevronRight className="h-3 w-3 opacity-0 -translate-x-1 group-hover/author:opacity-100 group-hover/author:translate-x-0 transition-all text-primary" />
            </Link>
            <div className="flex items-center gap-2 text-[11px] text-muted-foreground font-medium">
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {post.timestamp ? formatDistanceToNow(post.timestamp, { addSuffix: true }) : 'Just now'}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                {isGlobalFeed ? <Globe className="h-3 w-3" /> : <MapPin className="h-3 w-3" />}
                {isGlobalFeed ? 'Global' : `${post.distance.toFixed(1)} km`}
              </span>
            </div>
          </div>
          <Badge variant="outline" className={cn("status-pill border-none", categoryColors[post.category])}>
              <span className="mr-1.5">{categoryIcons[post.category]}</span>
              {post.category}
          </Badge>
        </CardHeader>
        
        <div className="relative aspect-[16/10] w-full overflow-hidden mx-auto max-w-[calc(100%-2.5rem)] rounded-2xl shadow-inner">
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
              className="object-cover transition-transform duration-700 group-hover:scale-110"
            />
          )}
          
          <div className="absolute top-4 left-4 flex flex-col gap-2">
            {post.urgency === 'high' && post.status !== 'resolved' && (
              <Badge className="bg-destructive text-white border-none shadow-lg px-3 py-1 text-[10px] font-black uppercase tracking-widest animate-pulse">
                Critical
              </Badge>
            )}
          </div>
          <div className="absolute bottom-4 left-4">
             <Badge className={cn("border-none shadow-xl px-3 py-1 text-[10px] font-black uppercase tracking-widest", currentStatus.bg, currentStatus.color)}>
              <span className="mr-1.5">{currentStatus.icon}</span>
              {currentStatus.text}
            </Badge>
          </div>
        </div>

        <CardContent className="p-6 pt-5 space-y-2">
          <CardTitle className="text-xl font-black font-headline leading-tight tracking-tight text-slate-900 group-hover:text-primary transition-colors cursor-pointer">
            {post.title}
          </CardTitle>
          <CardDescription className="text-sm font-medium text-slate-600 line-clamp-2 leading-relaxed italic">
            "{post.description}"
          </CardDescription>
        </CardContent>

        <CardFooter className="flex flex-col items-start gap-4 p-6 pt-0">
          <div className="flex w-full items-center justify-between border-t border-slate-100 pt-5">
              <div className="flex items-center gap-5">
                  <div className="flex flex-col">
                      <span className="text-lg font-black text-slate-900 leading-none">{post.upvotes}</span>
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-tighter">Upvotes</span>
                  </div>
                  <div className="flex flex-col">
                      <span className="text-lg font-black text-slate-900 leading-none">{post.volunteers}</span>
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-tighter">Helpers</span>
                  </div>
              </div>

              <div className="flex items-center gap-2">
                {post.status !== 'resolved' ? (
                  <>
                    <Button 
                      size="sm" 
                      variant={isUpvoted ? "default" : "secondary"} 
                      onClick={handleUpvote} 
                      disabled={!user || isVolunteered}
                      className="rounded-full h-10 px-5 font-bold shadow-sm transition-all active:scale-95"
                    >
                      <ThumbsUp className={cn("mr-2 h-4 w-4", isUpvoted && "fill-current animate-in zoom-in-50")} />
                      {isUpvoted ? 'Voted' : 'Boost'}
                    </Button>
                    <Button 
                      size="sm" 
                      variant={isVolunteered ? "default" : "secondary"} 
                      onClick={() => setIsVolunteerDialogOpen(true)} 
                      disabled={!user}
                      className={cn("rounded-full h-10 px-5 font-bold shadow-sm transition-all active:scale-95", isVolunteered ? "bg-emerald-600 hover:bg-emerald-700" : "")}
                    >
                      <HandHeart className="mr-2 h-4 w-4" />
                      {isVolunteered ? 'Joined' : 'Lend Hand'}
                    </Button>
                  </>
                ) : (
                  resolver && (
                    <div className="flex items-center gap-2 p-1.5 pr-4 rounded-full bg-emerald-50 border border-emerald-100 transition-all hover:bg-emerald-100">
                      <Avatar className="h-7 w-7 border-2 border-white">
                         <AvatarImage src={resolver.avatarUrl} />
                         <AvatarFallback className="text-[8px] font-bold">{resolver.name?.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <span className="text-[11px] text-emerald-800 font-bold whitespace-nowrap">
                        Fixed by {resolver.name}
                      </span>
                    </div>
                  )
                )}
              </div>
          </div>

          {canMarkAsResolved && (
            <Button 
              variant="default" 
              className="w-full bg-emerald-600 text-white hover:bg-emerald-700 rounded-full h-12 font-black shadow-xl shadow-emerald-200 transition-all active:scale-95"
              onClick={() => setIsResolveDialogOpen(true)}
            >
              <CheckCircle2 className="mr-2 h-5 w-5" />
              COMPLETE MISSION
            </Button>
          )}
        </CardFooter>
      </Card>
      
      {/* Dialogs remain functional but can be restyled if needed */}
      <Dialog open={isVolunteerDialogOpen} onOpenChange={setIsVolunteerDialogOpen}>
          <DialogContent className="sm:max-w-md rounded-[2rem] border-none shadow-2xl">
              <DialogHeader>
                  <DialogTitle className="text-2xl font-black font-headline">{isVolunteered ? "Withdraw Assistance?" : "Join the effort?"}</DialogTitle>
                   <DialogDescription className="text-base font-medium leading-relaxed">
                      {isVolunteered 
                          ? "We appreciate your intention, but are you sure you need to step back? The community still needs heroes."
                          : "Thank you for stepping up! By joining, you're signaling to neighbors that you're ready to help. Coordinate with others in the hub."
                      }
                  </DialogDescription>
              </DialogHeader>
              <DialogFooter className="gap-2 pt-4">
                  <DialogClose asChild>
                      <Button variant="ghost" className="rounded-full px-6 font-bold">Maybe later</Button>
                  </DialogClose>
                  <Button onClick={confirmVolunteer} variant={isVolunteered ? "destructive" : "default"} className="rounded-full px-8 font-black">
                      {isVolunteered ? "Yes, Withdraw" : "I'm in!"}
                  </Button>
              </DialogFooter>
          </DialogContent>
      </Dialog>

      <Dialog open={isResolveDialogOpen} onOpenChange={setIsResolveDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-[2rem] border-none shadow-2xl">
            <DialogHeader>
                <DialogTitle className="text-2xl font-black font-headline">Verify Resolution</DialogTitle>
                <DialogDescription className="text-base font-medium leading-relaxed">
                    Great work! To finalize this fix, upload a photo showing the resolved issue. Our AI will verify it against the original report.
                </DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 py-6">
                <div className="grid w-full items-center gap-3">
                    <Label htmlFor="picture" className="font-bold text-slate-900">After Photo</Label>
                    <div className="flex flex-col gap-4">
                        <label className="flex h-40 w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-[2rem] border-2 border-dashed border-primary/20 bg-primary/5 hover:bg-primary/10 transition-all group/upload overflow-hidden relative">
                            {resolvedImagePreview ? (
                                <Image src={resolvedImagePreview} alt="Preview" fill className="object-cover transition-transform group-hover/upload:scale-105" />
                            ) : (
                                <>
                                    <div className="p-4 bg-white rounded-full shadow-lg group-hover/upload:scale-110 transition-transform">
                                        <Upload className="h-6 w-6 text-primary" />
                                    </div>
                                    <span className="text-xs font-bold text-slate-500 text-center px-10">Select evidence photo</span>
                                </>
                            )}
                            <Input id="picture" type="file" className="sr-only" accept="image/*" onChange={handleFileChange} />
                        </label>
                    </div>
                </div>
            </div>
            <DialogFooter className="gap-2">
                <DialogClose asChild>
                    <Button variant="ghost" className="rounded-full px-6 font-bold">Cancel</Button>
                </DialogClose>
                <Button onClick={handleMarkAsResolved} disabled={!resolvedImageFile || isSubmittingResolution} className="bg-emerald-600 hover:bg-emerald-700 rounded-full px-8 font-black shadow-lg shadow-emerald-200">
                    {isSubmittingResolution ? <Loader className="mr-2 h-4 w-4 animate-spin" /> : <FileCheck className="mr-2 h-4 w-4" />}
                    AI VERIFY
                </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}