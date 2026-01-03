// 'use client';

// import type { ReactElement } from 'react';
// import { useState, useEffect, useMemo } from 'react';
// import { AlertCircle, Loader, MapPinOff } from 'lucide-react';
// import PostCard from '@/components/post-card';
// import FeedControls from '@/components/feed-controls';
// import { Button } from '@/components/ui/button';
// import { Skeleton } from '@/components/ui/skeleton';
// import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
// import { useLocation } from '@/hooks/use-location';
// import type { Post, PostWithDistance, SortType } from '@/lib/types';
// import { calculateDistance } from '@/lib/utils';
// import { prioritizePosts } from '@/ai/flows/prioritize';
// import Link from 'next/link';
// import { useCollection, useFirestore } from '@/firebase';
// import { collection, query, orderBy, limit, Timestamp } from 'firebase/firestore';

// const POST_RADIUS_KM = 10;
// const GLOBAL_FEED_POST_LIMIT = 50;

// export default function Home(): ReactElement {
//   const { location, error: locationError, getLocation } = useLocation();
//   const [sortType, setSortType] = useState<SortType>('priority');
//   const [isClient, setIsClient] = useState(false);
//   const [feedType, setFeedType] = useState<'nearby' | 'global'>('global');
  
//   const firestore = useFirestore();

//   const postsRef = useMemo(() => firestore ? collection(firestore, 'posts') : null, [firestore]);
//   const postsQuery = useMemo(() => {
//     if (!postsRef) return null;
//     return query(postsRef, orderBy('timestamp', 'desc'), limit(GLOBAL_FEED_POST_LIMIT));
//   }, [postsRef]);

//   const { data: allPosts, isLoading: isLoadingPosts, error: postsError } = useCollection<Post>(postsQuery);

//   const postsWithDistance: PostWithDistance[] = useMemo(() => {
//     if (!allPosts) return [];
    
//     const processedPosts = allPosts.map(post => {
//       // Ensure timestamp is a JS Date object
//       const timestamp = post.timestamp instanceof Timestamp ? post.timestamp.toDate() : new Date(post.timestamp);
//       return {
//         ...post,
//         timestamp,
//         distance: location ? calculateDistance(location.latitude, location.longitude, post.lat, post.lng) : -1,
//       };
//     });

//     if (feedType === 'nearby' && location) {
//       return processedPosts.filter(post => post.distance <= POST_RADIUS_KM);
//     }
    
//     return processedPosts;
//   }, [allPosts, location, feedType]);


//   const sortedPosts = useMemo(() => {
//     let sorted = [...postsWithDistance];
//     // If global feed is selected, 'distance' sort is not applicable, so default to 'priority'
//     const currentSortType = feedType === 'global' && sortType === 'distance' ? 'priority' : sortType;

//     switch (currentSortType) {
//       case 'latest':
//         // getTime() works reliably on Date objects
//         sorted.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
//         break;
//       case 'upvotes':
//         sorted.sort((a, b) => b.upvotes - a.upvotes);
//         break;
//       case 'distance':
//         // This case is now only active for 'nearby' feed
//         sorted.sort((a, b) => a.distance - b.distance);
//         break;
//       case 'priority':
//       default:
//         // prioritizePosts should expect PostWithDistance which has a Date object for timestamp
//         sorted = prioritizePosts(sorted);
//         break;
//     }
//     return sorted;
//   }, [postsWithDistance, sortType, feedType]);

//   useEffect(() => {
//     setIsClient(true);
//   }, []);

//   useEffect(() => {
//     if (location) {
//       setFeedType('nearby');
//     } else {
//       setFeedType('global');
//     }
//   }, [location]);


//   if (!isClient || isLoadingPosts) {
//     return (
//       <div className="container mx-auto max-w-lg p-4">
//         <div className="my-6 flex justify-between items-center">
//           <Skeleton className="h-10 w-48" />
//           <Skeleton className="h-10 w-64" />
//         </div>
//         <div className="grid gap-6 sm:grid-cols-1">
//           {[...Array(3)].map((_, i) => (
//             <div key={i} className="space-y-3 rounded-lg border p-4">
//               <div className="flex items-center gap-4">
//                 <Skeleton className="h-10 w-10 rounded-full" />
//                 <div className="space-y-2">
//                     <Skeleton className="h-4 w-24" />
//                     <Skeleton className="h-3 w-20" />
//                 </div>
//               </div>
//               <Skeleton className="h-48 w-full rounded-md" />
//               <Skeleton className="h-6 w-3/4" />
//               <Skeleton className="h-4 w-full" />
//               <Skeleton className="h-4 w-5/6" />
//                <div className="flex justify-between pt-2">
//                 <Skeleton className="h-10 w-32" />
//                 <Skeleton className="h-10 w-32" />
//               </div>
//             </div>
//           ))}
//         </div>
//       </div>
//     );
//   }

//   if (!location && !locationError && !allPosts) {
//     return (
//       <div className="flex h-[calc(100vh-10rem)] flex-col items-center justify-center gap-4 text-center">
//         <Loader className="h-12 w-12 animate-spin text-primary" />
//         <h2 className="text-xl font-semibold">Finding what's happening...</h2>
//         <p className="text-muted-foreground">
//           Getting your location to find posts around you.
//         </p>
//       </div>
//     );
//   }
  

//   return (
//     <div className="container mx-auto max-w-lg p-4">
//         {locationError && (
//              <Alert variant="default" className="mb-6 bg-yellow-50 border-yellow-200 text-yellow-800 dark:bg-yellow-900/30 dark:border-yellow-800 dark:text-yellow-300 [&>svg]:text-yellow-600 dark:[&>svg]:text-yellow-400">
//              <AlertCircle className="h-4 w-4" />
//              <AlertTitle>Showing Global Feed</AlertTitle>
//              <AlertDescription>
//                Could not get your location. Please enable location services to see nearby posts.
//                <Button variant="secondary" size="sm" onClick={getLocation} className="mt-2 ml-auto block">
//                  Retry
//                </Button>
//              </AlertDescription>
//            </Alert>
//         )}
//       <FeedControls sortType={sortType} onSortChange={setSortType} isGlobalFeed={feedType === 'global'} />

//       {postsError && (
//         <Alert variant="destructive">
//           <AlertCircle className="h-4 w-4" />
//           <AlertTitle>Error loading posts</AlertTitle>
//           <AlertDescription>
//             There was a problem loading the feed. Please try again later.
//           </AlertDescription>
//         </Alert>
//       )}

//       {sortedPosts.length > 0 ? (
//         <div className="grid gap-6 sm:grid-cols-1">
//           {sortedPosts.map((post) => (
//             <PostCard key={post.id} post={post} isGlobalFeed={feedType === 'global'} />
//           ))}
//         </div>
//       ) : (
//         !isLoadingPosts && (
//             <div className="mt-12 flex flex-col items-center justify-center gap-4 rounded-lg border-2 border-dashed border-border bg-card p-12 text-center">
//               <MapPinOff className="h-12 w-12 text-muted-foreground" />
//               <h2 className="text-xl font-semibold">Nothing to see here... yet!</h2>
//               <p className="max-w-md text-muted-foreground">
//                 {feedType === 'nearby' 
//                   ? `There are no posts within a ${POST_RADIUS_KM}km radius. Be the first to post in your area!`
//                   : `No posts have been created yet. Start the conversation!`}
//               </p>
//               <Button asChild>
//                 <Link href="/create-post">Be the First to Post</Link>
//               </Button>
//             </div>
//         )
//       )}
//     </div>
//   );
// }

'use client';

import type { ReactElement } from 'react';
import { useState, useEffect, useMemo } from 'react';
import { AlertCircle, MapPinOff } from 'lucide-react';
import Link from 'next/link';
import { collection, query, orderBy, limit, Timestamp } from 'firebase/firestore';

import PostCard from '@/components/post-card';
import FeedControls from '@/components/feed-controls';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

import { useLocation } from '@/hooks/use-location';
import { useCollection, useFirestore } from '@/firebase';
import type { Post, PostWithDistance, SortType } from '@/lib/types';
import { calculateDistance } from '@/lib/utils';
import { prioritizePosts } from '@/ai/flows/prioritize';

const POST_RADIUS_KM = 10;
const GLOBAL_FEED_POST_LIMIT = 50;

export default function Home(): ReactElement {
  const { location, error: locationError, getLocation } = useLocation();
  const firestore = useFirestore();

  const [sortType, setSortType] = useState<SortType>('priority');
  const [feedType, setFeedType] = useState<'nearby' | 'global'>('global');
  const [finalPosts, setFinalPosts] = useState<PostWithDistance[]>([]);

  // 🔹 Firestore query (never null)
  const postsQuery = useMemo(() => {
    if (!firestore) return undefined;
    return query(
      collection(firestore, 'posts'),
      orderBy('timestamp', 'desc'),
      limit(GLOBAL_FEED_POST_LIMIT)
    );
  }, [firestore]);

  // 🔹 SAFE collection usage
  const collectionResult = useCollection<Post>(postsQuery);
  const allPosts: Post[] = collectionResult.data ?? [];
  const isLoadingPosts = collectionResult.isLoading;
  const postsError = collectionResult.error;

  // 🔹 Auto-switch to nearby once location is available
  useEffect(() => {
    if (location && feedType === 'global') {
      setFeedType('nearby');
    }
  }, [location, feedType]);

  // 🔹 Normalize timestamp + compute distance
  const postsWithDistance = useMemo<PostWithDistance[]>(() => {
    return allPosts
      .map((post) => {
        const timestamp =
          post.timestamp instanceof Timestamp
            ? post.timestamp.toDate()
            : new Date(post.timestamp);

        const distance =
          location && post.lat != null && post.lng != null
            ? calculateDistance(
                location.latitude,
                location.longitude,
                post.lat,
                post.lng
              )
            : Infinity;

        return { ...post, timestamp, distance };
      })
      .filter(
        (post) =>
          feedType === 'global' ||
          (location && post.distance <= POST_RADIUS_KM)
      );
  }, [allPosts, location, feedType]);

  // 🔹 Sorting (async-safe priority handling)
  useEffect(() => {
    let cancelled = false;

    async function sortPosts() {
      let sorted = [...postsWithDistance];

      const effectiveSort =
        feedType === 'global' && sortType === 'distance'
          ? 'priority'
          : sortType;

      switch (effectiveSort) {
        case 'latest':
          sorted.sort(
            (a, b) => b.timestamp.getTime() - a.timestamp.getTime()
          );
          break;

        case 'upvotes':
          sorted.sort((a, b) => b.upvotes - a.upvotes);
          break;

        case 'distance':
          sorted.sort((a, b) => a.distance - b.distance);
          break;

        case 'priority':
        default:
          sorted = await prioritizePosts(sorted);
      }

      if (!cancelled) {
        setFinalPosts(sorted);
      }
    }

    sortPosts();
    return () => {
      cancelled = true;
    };
  }, [postsWithDistance, sortType, feedType]);

  // 🔹 Loading skeleton
  if (isLoadingPosts) {
    return (
      <div className="container mx-auto max-w-lg p-4">
        <div className="my-6 flex justify-between items-center">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-10 w-64" />
        </div>
        <div className="grid gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="space-y-3 rounded-lg border p-4">
              <Skeleton className="h-48 w-full rounded-md" />
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-lg p-4">
      {locationError && (
        <Alert className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Showing Global Feed</AlertTitle>
          <AlertDescription>
            Location access failed. Enable location services to see nearby posts.
            <Button size="sm" onClick={getLocation} className="mt-2 block">
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <FeedControls
        sortType={sortType}
        onSortChange={setSortType}
        isGlobalFeed={feedType === 'global'}
      />

      {postsError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error loading posts</AlertTitle>
          <AlertDescription>
            Something went wrong. Please try again later.
          </AlertDescription>
        </Alert>
      )}

      {finalPosts.length > 0 ? (
        <div className="grid gap-6">
          {finalPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              isGlobalFeed={feedType === 'global'}
            />
          ))}
        </div>
      ) : (
        <div className="mt-12 flex flex-col items-center gap-4 text-center">
          <MapPinOff className="h-12 w-12 text-muted-foreground" />
          <h2 className="text-xl font-semibold">Nothing here yet</h2>
          <p className="text-muted-foreground">
            {feedType === 'nearby'
              ? `No posts within ${POST_RADIUS_KM}km.`
              : 'No posts have been created yet.'}
          </p>
          <Button asChild>
            <Link href="/create-post">Be the first to post</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
