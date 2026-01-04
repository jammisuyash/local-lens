'use client';

import { useUser } from '@/firebase';
import type { Post, User } from '@/lib/types';
import { useRouter } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from './ui/card';
import { Button } from './ui/button';
import { HandHeart, Megaphone, Users, AlertTriangle } from 'lucide-react';
import Link from 'next/link';

interface CommunityHubProps {
  posts: Post[];
  volunteers: User[];
}

export default function CommunityHub({ posts, volunteers }: CommunityHubProps) {
  const { user } = useUser();
  const router = useRouter();

  const openIssues = posts.filter(
    (p) => p.status === 'open' || p.status === 'in_progress'
  ).length;
  const totalVolunteers = volunteers.length;

  return (
    <Card className="sticky top-20">
      <CardHeader>
        <CardTitle className="font-headline">Community Hub</CardTitle>
        <CardDescription>
          An overview of your local community's activity.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-4 text-center">
          <div className="rounded-lg border bg-card p-4">
            <AlertTriangle className="mx-auto h-8 w-8 text-primary" />
            <p className="mt-2 text-2xl font-bold">{openIssues}</p>
            <p className="text-xs text-muted-foreground">Active Issues</p>
          </div>
          <div className="rounded-lg border bg-card p-4">
            <Users className="mx-auto h-8 w-8 text-primary" />
            <p className="mt-2 text-2xl font-bold">{totalVolunteers}</p>
            <p className="text-xs text-muted-foreground">Volunteers</p>
          </div>
        </div>

        {user && (
          <div className="space-y-2">
            <Button className="w-full" asChild>
              <Link href="/create-post">
                <Megaphone className="mr-2 h-4 w-4" /> Report an Issue
              </Link>
            </Button>
            <Button variant="secondary" className="w-full" asChild>
              <Link href="/volunteer-hub">
                <HandHeart className="mr-2 h-4 w-4" /> Volunteer Hub
              </Link>
            </Button>
          </div>
        )}

        {!user && (
          <div className="rounded-lg border border-dashed p-4 text-center">
            <p className="text-sm text-muted-foreground">
              <Link href="/login" className="font-semibold text-primary">
                Sign in
              </Link>{' '}
              to post issues and volunteer.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
