export type Category =
  | 'Garbage'
  | 'Potholes'
  | 'Water Issue'
  | 'Lost & Found'
  | 'Event'
  | 'News'
  | 'Other';

export interface Post {
  id: string;
  userId: string;
  category: Category;
  title: string;
  description: string;
  imageUrl: string;
  imageHint: string;
  lat: number;
  lng: number;
  upvotes: number;
  volunteers: number;
  timestamp: Date;
}

export interface PostWithDistance extends Post {
  distance: number;
}

export interface User {
  id: string;
  name: string;
  avatarUrl: string;
}

export type SortType = 'priority' | 'latest' | 'upvotes' | 'distance';
