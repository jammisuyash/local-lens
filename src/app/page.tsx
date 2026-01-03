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

  const loadPosts = useCallback(() => {
    const storedPosts = localStorage.getItem('mockPosts');
    if (storedPosts) {
      // Need to convert timestamp strings back to Date objects
      const parsedPosts = JSON.parse(storedPosts).map((p: any) => ({...p, timestamp: new Date(p.timestamp)}));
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
    }
  }, [location, allPosts]);

  const sortedPosts = useMemo(() => {
    let sorted = [...posts];
    switch (sortType) {
      case 'latest':
        sorted.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
        break;
      case 'upvotes':
        sorted.sort((a, b) => b.upvotes - a.upvotes);
        break;
      case 'distance':
        sorted.sort((a, b) => a.distance - b.distance);
        break;
      case 'priority':
      default:
        sorted = prioritizePosts(sorted);
        break;
    }
    return sorted;
  }, [posts, sortType]);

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

  if (locationError) {
    return (
      <div className="container mx-auto flex h-[calc(100vh-10rem)] max-w-lg items-center p-4">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Location Access Denied</AlertTitle>
          <AlertDescription>
            LocalLens needs your location to show nearby posts. Please enable location
            services in your browser settings and refresh the page.
            <Button variant="secondary" size="sm" onClick={getLocation} className="mt-4">
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!location) {
    return (
      <div className="flex h-[calc(100vh-10rem)] flex-col items-center justify-center gap-4 text-center">
        <Loader className="h-12 w-12 animate-spin text-primary" />
        <h2 className="text-xl font-semibold">Finding your location...</h2>
        <p className="text-muted-foreground">
          We need your location to find what's happening around you.
        </p>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-lg p-4">
      <FeedControls sortType={sortType} onSortChange={setSortType} />

      {sortedPosts.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-1">
          {sortedPosts.map((post) => (
            <PostCard key={post.id} post={post} />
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
