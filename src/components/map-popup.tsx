'use client';

import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { PostWithDistance, Category } from '@/lib/types';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import { ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';


interface MapPopupProps {
  post: PostWithDistance;
}

const categoryColors: Record<Category, string> = {
    Garbage: 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/50 dark:text-yellow-300 dark:border-yellow-800',
    Potholes: 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/50 dark:text-orange-300 dark:border-orange-800',
    'Water Issue': 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/50 dark:text-blue-300 dark:border-blue-800',
    'Lost & Found': 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/50 dark:text-green-300 dark:border-green-800',
    Event: 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/50 dark:text-purple-300 dark:border-purple-800',
    News: 'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/50 dark:text-indigo-300 dark:border-indigo-800',
    Other: 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-700/50 dark:text-gray-300 dark:border-gray-800',
};

export default function MapPopup({ post }: MapPopupProps) {
  const router = useRouter();

  // The map popup doesn't need to show full details, so we can't implement a direct link yet.
  // This is a placeholder for future navigation to a post detail page.
  const handleViewDetails = () => {
    // In a real app, you would navigate to a dynamic route like `/post/${post.id}`
    // For now, we'll just log it.
    console.log("Navigate to post:", post.id);
  };

  return (
    <Card className="w-64 border-none shadow-none">
      <CardHeader className="p-0">
         <div className="relative h-32 w-full">
              <Image
              src={post.imageUrl}
              alt={post.title}
              fill
              className="object-cover rounded-t-md"
              />
          </div>
      </CardHeader>
      <CardContent className="p-2">
        <Badge variant="outline" className={cn("text-xs mb-1", categoryColors[post.category])}>
            {post.category}
        </Badge>
        <p className="font-semibold text-sm leading-tight truncate">{post.title}</p>
        <p className="text-xs text-muted-foreground mt-1">
          {post.timestamp ? formatDistanceToNow(post.timestamp, { addSuffix: true }) : 'Just now'}
        </p>
      </CardContent>
    </Card>
  );
}
