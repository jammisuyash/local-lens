import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { Category, Post, PostWithDistance } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Radius of the Earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c; // Distance in km
  return distance;
}

const categoryPinColors: Record<Category, string> = {
    Garbage: '#f59e0b', // amber-500
    Potholes: '#f97316', // orange-500
    'Water Issue': '#3b82f6', // blue-500
    'Lost & Found': '#22c55e', // green-500
    Event: '#a855f7', // purple-500
    News: '#6366f1', // indigo-500
    Other: '#6b7280', // gray-500
};

export function getPinColor(post: Post | PostWithDistance) {
    if (post.status === 'resolved') {
        return '#84cc16'; // lime-500
    }
    if (post.urgency === 'high') {
        return '#ef4444'; // red-500
    }
    return categoryPinColors[post.category] || '#6b7280';
}
