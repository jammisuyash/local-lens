'use client';

import type { ReactElement } from 'react';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { AlertCircle, Loader, MapPinOff } from 'lucide-react';
import PostCard from '@/components/post-card';
import FeedControls from '@/components/feed-controls';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useLocation } from '@/hooks/use-location';
import { mockPosts as defaultMockPosts } from '@/lib/data';
import type { Post, PostWithDistance, SortType } from '@/lib/types';
import { calculateDistance } from '@/lib/utils';
import { prioritizePosts } from '@/ai/flows/prioritize';
import Link from 'next/link';

const POST_RADIUS_KM = 10;

export default function Home(): ReactElement {
  const { location, error: locationError, getLocation } = useLocation();
  const [allPosts, setAllPosts] = useState<Post[]>([]);
  const [posts, setPosts] = useState<PostWithDistance[]>([]);
  const [sortType, setSortType] = useState<SortType>('priority');
  const [isClient, setIsClient] = useState(false);
  const [feedType, setFeedType] = useState<'nearby' | 'global'>('nearby');

  const loadPosts = useCallback(() => {
    const storedPosts = localStorage.getItem('mockPosts');
    if (storedPosts) {
      const parsedPosts = JSON.parse(storedPosts).map((p: any) => ({
        ...p,
        timestamp: new Date(p.timestamp),
      }));
      setAllPosts(parsedPosts);
    } else {
      setAllPosts(defaultMockPosts);
      localStorage.setItem('mockPosts', JSON.stringify(defaultMockPosts));
    }
  }, []);

  useEffect(() => {
    setIsClient(true);
    loadPosts();
    getLocation();
  }, [loadPosts, getLocation]);

  useEffect(() => {
    if (location && allPosts.length > 0) {
      setFeedType('nearby');
      const postsWithDistance = allPosts.map((post) => {
        const distance = calculateDistance(
          location.latitude,
          location.longitude,
          post.lat,
          post.lng
        );
        return { ...post, distance };
      });

      const nearbyPosts = postsWithDistance.filter(
        (post) => post.distance <= POST_RADIUS_KM
      );

      setPosts(nearbyPosts);
    } else if (allPosts.length > 0) {
      // Fallback to global feed if location is not available
      setFeedType('global');
      const postsWithDistance = allPosts.map((post) => ({ ...post, distance: -1 }));
      setPosts(postsWithDistance);
    }
  }, [location, allPosts, locationError]);

  const sortedPosts = useMemo(() => {
    let sorted = [...posts];
    // Disable distance sort for global feed
    const currentSortType = feedType === 'global' && sortType === 'distance' ? 'priority' : sortType;

    switch (currentSortType) {
      case 'latest':
        sorted.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
        break;
      case 'upvotes':
        sorted.sort((a, b) => b.upvotes - a.upvotes);
        break;
      case 'distance':
        if (feedType === 'nearby') {
            sorted.sort((a, b) => a.distance - b.distance);
        }
        break;
      case 'priority':
      default:
        sorted = prioritizePosts(sorted);
        break;
    }
    return sorted;
  }, [posts, sortType, feedType]);

  if (!isClient) {
    return (
      <div className="container mx-auto max-w-lg p-4">
        <div className="my-6">
          <Skeleton className="h-10 w-64" />
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="space-y-4">
              <Skeleton className="h-48 w-full" />
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!location && !locationError && isClient) {
    return (
      <div className="flex h-[calc(100vh-10rem)] flex-col items-center justify-center gap-4 text-center">
        <Loader className="h-12 w-12 animate-spin text-primary" />
        <h2 className="text-xl font-semibold">Finding what's happening...</h2>
        <p className="text-muted-foreground">
          Getting your location to find posts around you.
        </p>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-lg p-4">
        {locationError && (
             <Alert variant="destructive" className="mb-6">
             <AlertCircle className="h-4 w-4" />
             <AlertTitle>Showing Global Feed</AlertTitle>
             <AlertDescription>
               Could not get your location. Please enable location services to see nearby posts.
               <Button variant="secondary" size="sm" onClick={getLocation} className="mt-2 ml-2">
                 Retry
               </Button>
             </AlertDescription>
           </Alert>
        )}
      <FeedControls sortType={sortType} onSortChange={setSortType} isGlobalFeed={feedType === 'global'} />

      {sortedPosts.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-1">
          {sortedPosts.map((post) => (
            <PostCard key={post.id} post={post} isGlobalFeed={feedType === 'global'} />
          ))}
        </div>
      ) : (
        <div className="mt-12 flex flex-col items-center justify-center gap-4 rounded-lg border-2 border-dashed border-border bg-card p-12 text-center">
          <MapPinOff className="h-12 w-12 text-muted-foreground" />
          <h2 className="text-xl font-semibold">Nothing to see here... yet!</h2>
          <p className="max-w-md text-muted-foreground">
            There are no posts within a {POST_RADIUS_KM}km radius, or you might be the first
            to post in your area.
          </p>
          <Button asChild>
            <Link href="/create-post">Be the First to Post</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
