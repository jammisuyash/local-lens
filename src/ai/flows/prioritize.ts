import type { PostWithDistance } from '@/lib/types';

// Mock AI-powered prioritization logic
const URGENT_CATEGORIES: string[] = ['Water Issue', 'Potholes', 'Garbage', 'Other'];
const HIGH_UPVOTE_THRESHOLD = 50;

/**
 * An AI tool that helps prioritize the display of urgent posts to make sure help comes to the people that need it faster.
 * @param posts An array of posts to be prioritized.
 * @returns A new array of posts, sorted by priority.
 */
export function prioritizePosts(posts: PostWithDistance[]): PostWithDistance[] {
  // Create a copy to avoid mutating the original array
  const postsCopy = [...posts];

  const getPriorityScore = (post: PostWithDistance): number => {
    let score = 0;

    // Time-based decay: newer posts are more relevant
    const hoursOld = (new Date().getTime() - post.timestamp.getTime()) / (1000 * 60 * 60);
    score += Math.max(0, 100 - hoursOld); // Score decreases over time

    // Category-based urgency
    if (URGENT_CATEGORIES.includes(post.category)) {
      score += 150;
      if (post.category === 'Water Issue') score += 50; // Extra points for water issues
    }

    // Upvote-based social proof
    score += post.upvotes * 1.5;

    // High engagement bonus
    if (post.upvotes > HIGH_UPVOTE_THRESHOLD) {
      score += 100;
    }

    // Volunteer activity indicates community engagement
    score += post.volunteers * 10;
    
    // Proximity bonus: closer issues are more relevant
    score += Math.max(0, 50 - post.distance * 5);

    return score;
  };

  postsCopy.sort((a, b) => getPriorityScore(b) - getPriorityScore(a));

  return postsCopy;
}
