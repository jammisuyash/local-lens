'use client';

import type { ReactElement } from 'react';
import { useState, useEffect, useMemo } from 'react';
import { AlertCircle, MapPinOff, Loader, Sparkles } from 'lucide-react';
import Link from 'next/link';
import {
  collection,
  query,
  orderBy,
  limit,
  Timestamp,
  where,
} from 'firebase/firestore';
import dynamic from 'next/dynamic';

import PostCard from '@/components/post-card';
import FeedControls from '@/components/feed-controls';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import CommunityHub from '@/components/community-hub';
import LandingPage from '@/components/landing-page';

import { useLocation } from '@/hooks/use-location';
import { useCollection, useFirestore, useUser } from '@/firebase';
import type { Post, PostWithDistance, SortType, User as AppUser, ViewType } from '@/lib/types';
import { calculateDistance } from '@/lib/utils';
import { prioritizePosts } from '@/ai/flows/prioritize';

const MapView = dynamic(() => import('@/components/map-view'), { 
    ssr: false,
    loading: () => <Skeleton className="h-[600px] w-full rounded-[2rem]" />
});

const POST_RADIUS_KM = 10;
const GLOBAL_FEED_POST_LIMIT = 50;

export default function Home(): ReactElement {
  const { user, isUserLoading: isAuthLoading } = useUser();
  const { location, error: locationError, getLocation } = useLocation();
  const firestore = useFirestore();

  const [sortType, setSortType] = useState<SortType>('priority');
  const [feedType, setFeedType] = useState<'nearby' | 'global'>('global');
  const [viewType, setViewType] = useState<ViewType>('list');
  const [finalPosts, setFinalPosts] = useState<PostWithDistance[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const postsQuery = useMemo(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'posts'),
      orderBy('timestamp', 'desc'),
      limit(GLOBAL_FEED_POST_LIMIT)
    );
  }, [firestore, user]);

  const volunteersQuery = useMemo(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'users'),
      where('isVolunteer', '==', true)
    );
  }, [firestore, user]);

  const { data: allPosts, isLoading: isLoadingPosts, error: postsError } =
    useCollection<Post>(postsQuery);
  const { data: volunteers, isLoading: isLoadingVolunteers } =
    useCollection<AppUser>(volunteersQuery);

  useEffect(() => {
    if (!user || isLoadingPosts || !allPosts) {
      setFinalPosts([]);
      return;
    }

    let cancelled = false;
    setIsProcessing(true);

    const currentFeedType = location ? 'nearby' : 'global';
    setFeedType(currentFeedType);

    const processPosts = async () => {
      const postsWithDistance = allPosts.map((post) => {
          const timestamp = post.timestamp instanceof Timestamp ? post.timestamp.toDate() : new Date(post.timestamp as any);
          const distance = location && post.lat != null && post.lng != null
              ? calculateDistance(location.latitude, location.longitude, post.lat, post.lng)
              : Infinity;
          return { ...post, timestamp, distance };
        })
        .filter((post) => currentFeedType === 'global' ? true : post.distance <= POST_RADIUS_KM);

      let sorted = [...postsWithDistance];
      const effectiveSort = currentFeedType === 'global' && sortType === 'distance' ? 'priority' : sortType;

      switch (effectiveSort) {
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

      if (!cancelled) {
        setFinalPosts(sorted);
        setIsProcessing(false);
      }
    };

    processPosts();

    return () => {
      cancelled = true;
    };
  }, [allPosts, location, sortType, isLoadingPosts, user]);

  const isLoading = isAuthLoading || (user && (isLoadingPosts || isProcessing || isLoadingVolunteers));
  const initialViewState = location 
    ? { latitude: location.latitude, longitude: location.longitude, zoom: 12 } 
    : { latitude: 34.0522, longitude: -118.2437, zoom: 9 };

  if (isLoading) {
    return (
      <div className="container mx-auto max-w-6xl p-8 flex items-center justify-center min-h-[50vh]">
        <div className="flex flex-col items-center gap-4">
          <Loader className="h-10 w-10 animate-spin text-primary" />
          <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Syncing with community...</p>
        </div>
      </div>
    );
  }
  
  if (!user) {
    return <LandingPage />;
  }

  return (
    <div className="container mx-auto max-w-6xl p-6 lg:p-10">
      <div className="lg:grid lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-8">
          {locationError && (
            <Alert variant="default" className="mb-10 bg-amber-50 border-amber-200 text-amber-800 rounded-[2rem] p-6 shadow-lg shadow-amber-200/20">
              <AlertCircle className="h-5 w-5 text-amber-600" />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full">
                <div>
                  <AlertTitle className="font-black text-lg">Showing Global Feed</AlertTitle>
                  <AlertDescription className="font-medium opacity-80">
                    Location is off. We're showing you the world! Enable location for local updates.
                  </AlertDescription>
                </div>
                <Button variant="outline" size="sm" onClick={getLocation} className="rounded-full font-bold border-amber-300 hover:bg-amber-100">
                  Enable Nearby
                </Button>
              </div>
            </Alert>
          )}

          <FeedControls
            sortType={sortType}
            onSortChange={setSortType}
            viewType={viewType}
            onViewChange={setViewType}
            isGlobalFeed={feedType === 'global'}
          />

          {postsError && (
            <Alert variant="destructive" className="rounded-[2rem] p-6 mb-10">
              <AlertCircle className="h-5 w-5" />
              <AlertTitle className="font-black">Sync Interrupted</AlertTitle>
              <AlertDescription className="font-medium">We couldn't reach the local server. Please check your signal.</AlertDescription>
            </Alert>
          )}

          {finalPosts.length > 0 ? (
            viewType === 'list' ? (
                <div className="grid gap-10">
                {finalPosts.map((post) => (
                    <PostCard
                    key={post.id}
                    post={post}
                    isGlobalFeed={feedType === 'global'}
                    />
                ))}
                </div>
            ) : (
                <div className="aspect-[16/10] h-[650px] w-full social-card overflow-hidden">
                    <MapView posts={finalPosts} initialViewState={initialViewState} />
                </div>
            )
          ) : (
            <div className="mt-12 flex flex-col items-center justify-center gap-6 rounded-[3rem] border-4 border-dashed border-slate-100 p-20 text-center bg-white/50">
              <div className="bg-slate-50 p-6 rounded-full">
                <MapPinOff className="h-16 w-16 text-slate-200" />
              </div>
              <div className="space-y-2">
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">The map is quiet...</h2>
                <p className="max-w-md text-slate-500 font-medium text-lg leading-relaxed">No posts found in your area yet. Be the first to report something or switch to global.</p>
              </div>
              <div className="flex items-center gap-4">
                <Button asChild size="lg" className="rounded-full px-8 font-black shadow-xl shadow-primary/20 h-14">
                  <Link href="/create-post">REPORT FIRST ISSUE</Link>
                </Button>
                <Button variant="ghost" onClick={() => setFeedType('global')} className="rounded-full font-bold h-14 px-8">
                  Switch to Global
                </Button>
              </div>
            </div>
          )}
        </div>

        <aside className="hidden lg:block lg:col-span-4 pt-16">
          <div className="sticky top-28 space-y-6">
            <CommunityHub
              posts={allPosts ?? []}
              volunteers={volunteers ?? []}
            />
            
            {/* AI Insights Card Placeholder */}
            <div className="social-card p-6 bg-gradient-to-br from-primary to-indigo-600 text-white border-none">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="h-5 w-5 text-white animate-pulse" />
                <span className="text-xs font-black uppercase tracking-widest opacity-80">Community AI</span>
              </div>
              <h3 className="text-xl font-black mb-2 leading-tight">Collective Intelligence is active.</h3>
              <p className="text-sm font-medium opacity-90 leading-relaxed mb-4">AI is currently sorting issues by community urgency and verified results.</p>
              <div className="h-1 bg-white/20 rounded-full w-full overflow-hidden">
                <div className="h-full bg-white/60 w-[70%] animate-pulse" />
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}