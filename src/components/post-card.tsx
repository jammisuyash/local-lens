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
} from 'lucide-react';
import type { PostWithDistance, Category } from '@/lib/types';
import { mockUsers } from '@/lib/data';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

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

export default function PostCard({ post, isGlobalFeed }: PostCardProps) {
  const [upvotes, setUpvotes] = useState(post.upvotes);
  const [volunteers, setVolunteers] = useState(post.volunteers);
  const [isUpvoted, setIsUpvoted] = useState(false);
  const [isVolunteered, setIsVolunteered] = useState(false);
  const { toast } = useToast();

  const user = mockUsers.find((u) => u.id === post.userId);

  const handleUpvote = () => {
    if (isUpvoted) {
      setUpvotes((prev) => prev - 1);
      setIsUpvoted(false);
    } else {
      setUpvotes((prev) => prev + 1);
      setIsUpvoted(true);
      if(isVolunteered) {
        setVolunteers((prev) => prev - 1);
        setIsVolunteered(false);
      }
    }
  };

  const handleVolunteer = () => {
    if(isVolunteered) {
        setVolunteers((prev) => prev - 1);
        setIsVolunteered(false);
    } else {
        setVolunteers((prev) => prev + 1);
        setIsVolunteered(true);
        if(isUpvoted) {
            setUpvotes((prev) => prev - 1);
            setIsUpvoted(false);
        }
        toast({
          title: "Thank you for volunteering!",
          description: "Your help makes the community better.",
        });
    }
  };
  
  const urgencyClass = post.urgency === 'high' ? 'border-red-500 animate-pulse-border' : '';


  return (
    <Card className={cn("flex flex-col overflow-hidden shadow-md transition-shadow hover:shadow-xl", urgencyClass)}>
      <CardHeader className="flex flex-row items-center gap-4 p-4">
        <Avatar>
          <AvatarImage src={user?.avatarUrl} alt={user?.name} />
          <AvatarFallback>{user?.name.charAt(0)}</AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <p className="font-semibold">{user?.name}</p>
          <p className="text-xs text-muted-foreground">
            {formatDistanceToNow(post.timestamp, { addSuffix: true })}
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
          className="object-cover"
          data-ai-hint={post.imageHint}
        />
      </div>
      <CardContent className="flex-1 p-4">
        <CardTitle className="mb-2 text-lg font-bold font-headline">{post.title}</CardTitle>
        <CardDescription>{post.description}</CardDescription>
      </CardContent>
      <CardFooter className="flex flex-col items-start gap-4 bg-muted/50 p-4">
        <div className="flex w-full items-center justify-between text-sm text-muted-foreground">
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
        <div className="grid w-full grid-cols-2 gap-2">
          <Button variant={isUpvoted ? "default" : "outline"} onClick={handleUpvote}>
            <ThumbsUp className="mr-2 h-4 w-4" />
            Upvote ({upvotes})
          </Button>
          <Button variant={isVolunteered ? "secondary" : "outline"} className={isVolunteered ? 'bg-accent text-accent-foreground hover:bg-accent/90' : ''} onClick={handleVolunteer}>
            <HandHeart className="mr-2 h-4 w-4" />
            I can help ({volunteers})
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
