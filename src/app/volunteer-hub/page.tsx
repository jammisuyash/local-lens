'use client';

import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  useFirestore,
  useUser,
  setDocumentNonBlocking,
  useCollection,
  useDoc,
} from '@/firebase';
import {
  doc,
  collection,
  query,
  where,
  writeBatch,
  arrayUnion,
  arrayRemove,
  addDoc,
} from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import {
  HandHeart,
  Loader,
  MapPin,
  Users,
  PlusCircle,
  LogOut,
  UserPlus,
} from 'lucide-react';
import { useLocation } from '@/hooks/use-location';
import { calculateDistance } from '@/lib/utils';
import type { User, Team } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';

interface VolunteerWithDistance extends User {
  distance?: number;
}

interface TeamWithDistance extends Team {
  distance?: number;
  leader?: User;
}

const TEAMS_RADIUS_KM = 50;

export default function VolunteerHubPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { location } = useLocation();
  const { toast } = useToast();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const [isCreateTeamOpen, setCreateTeamOpen] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamDescription, setNewTeamDescription] = useState('');

  const userDocRef = useMemo(
    () => (user && firestore ? doc(firestore, 'users', user.uid) : null),
    [user, firestore]
  );
  const { data: userProfile, isLoading: isProfileLoading } =
    useDoc<User>(userDocRef);

  // Strictly gate collection queries by user authentication
  const volunteersQuery = useMemo(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'users'), where('isVolunteer', '==', true));
  }, [firestore, user]);

  const { data: volunteers, isLoading: isLoadingVolunteers } =
    useCollection<User>(volunteersQuery);

  const teamsQuery = useMemo(
    () => (firestore && user ? collection(firestore, 'teams') : null),
    [firestore, user]
  );
  const { data: allTeams, isLoading: isLoadingTeams } =
    useCollection<Team>(teamsQuery);
  
  const userTeamRef = useMemo(() => {
    if (!firestore || !userProfile?.teamId) return null;
    return doc(firestore, 'teams', userProfile.teamId);
  }, [firestore, userProfile?.teamId]);

  const { data: userTeam, isLoading: isUserTeamLoading } = useDoc<Team>(userTeamRef);
  
  const teamMembersQuery = useMemo(() => {
    if (!firestore || !user || !userTeam?.memberIds || userTeam.memberIds.length === 0) {
      return null;
    }
    return query(
      collection(firestore, 'users'), 
      where('id', 'in', userTeam.memberIds)
    );
  }, [firestore, user, userTeam]);

  const { data: teamMembers, isLoading: isLoadingTeamMembers } = useCollection<User>(teamMembersQuery);

  useEffect(() => {
    setIsClient(true);
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

  const handleRegister = async () => {
    if (!user || !firestore || !location || !userDocRef) {
      toast({
        variant: 'destructive',
        title: 'Could not register',
        description: 'You must be logged in and have location enabled.',
      });
      return;
    }
    setIsSubmitting(true);
    const userData = {
      isVolunteer: true,
      latitude: location.latitude,
      longitude: location.longitude,
    };
    setDocumentNonBlocking(userDocRef, userData, { merge: true });
    toast({ title: 'Registration Successful!', description: "You're now a volunteer. Thank you for your service!" });
    setIsSubmitting(false);
  };
  
  const handleCreateTeam = async () => {
    if (!user || !firestore || !location || !userProfile || !newTeamName || !userDocRef) return;
    setIsSubmitting(true);
    
    if (userProfile.teamId) {
        toast({ variant: 'destructive', title: 'Already in a team', description: 'Please leave your current team before creating a new one.' });
        setIsSubmitting(false);
        return;
    }

    try {
      const newTeamData: Omit<Team, 'id'> = {
          name: newTeamName,
          description: newTeamDescription,
          leaderId: user.uid,
          latitude: location.latitude,
          longitude: location.longitude,
          memberIds: [user.uid],
      };
      const newTeamRef = await addDoc(collection(firestore, 'teams'), newTeamData);
      if (newTeamRef) {
          setDocumentNonBlocking(userDocRef, { teamId: newTeamRef.id }, { merge: true });
          toast({ title: 'Team Created!', description: `Team "${newTeamName}" has been established.` });
      }
    } catch(e) {
      toast({ variant: 'destructive', title: 'Error', description: 'Could not create the team at this time.'})
    } finally {
        setIsSubmitting(false);
        setCreateTeamOpen(false);
        setNewTeamName('');
        setNewTeamDescription('');
    }
  }

  const handleJoinTeam = async (teamId: string) => {
    if (!user || !firestore || !userDocRef || !userProfile) return;
     if (userProfile.teamId) {
        toast({ variant: 'destructive', title: 'Already in a team', description: 'You can only be in one team at a time.' });
        return;
    }
    const teamRef = doc(firestore, 'teams', teamId);
    try {
      const batch = writeBatch(firestore);
      batch.update(teamRef, { memberIds: arrayUnion(user.uid) });
      batch.update(userDocRef, { teamId });
      await batch.commit();
      toast({ title: 'Welcome Aboard!', description: 'You have joined the team.' });
    } catch (e) {
       toast({ variant: 'destructive', title: 'Error', description: 'Problem joining the team.'})
    }
  }

  const handleLeaveTeam = async () => {
    if (!user || !firestore || !userDocRef || !userTeam) return;
    const teamRef = doc(firestore, 'teams', userTeam.id);
    const batch = writeBatch(firestore);
    batch.update(userDocRef, { teamId: null });
    
    if (userTeam.memberIds.length <= 1) {
        batch.delete(teamRef);
    } else {
        const updates: any = { memberIds: arrayRemove(user.uid) };
        if (userTeam.leaderId === user.uid) {
            updates.leaderId = userTeam.memberIds.find(id => id !== user.uid);
        }
        batch.update(teamRef, updates);
    }
    
    try {
      await batch.commit();
      toast({ title: 'You have left the team.' });
    } catch (e) {
      toast({ variant: 'destructive', title: 'Error', description: 'Problem leaving the team.'})
    }
  }

  const volunteersWithDistance: VolunteerWithDistance[] = useMemo(() => {
    if (!volunteers) return [];
    if (!location) return volunteers;
    return volunteers
      .map((v) => ({
        ...v,
        distance: v.latitude && v.longitude ? calculateDistance(location.latitude, location.longitude, v.latitude, v.longitude) : undefined,
      }))
      .sort((a, b) => {
        if (a.distance === undefined) return 1;
        if (b.distance === undefined) return -1;
        return a.distance - b.distance;
      });
  }, [volunteers, location]);

  const nearbyTeams: TeamWithDistance[] = useMemo(() => {
    if (!allTeams || !location) return [];
    return allTeams.map(team => ({
        ...team,
        distance: calculateDistance(location.latitude, location.longitude, team.latitude, team.longitude)
    }))
    .filter(team => team.distance <= TEAMS_RADIUS_KM && team.id !== userProfile?.teamId)
    .sort((a,b) => a.distance - b.distance);
  }, [allTeams, location, userProfile]);

  const isLoading = isUserLoading || isProfileLoading || isLoadingVolunteers || isLoadingTeams || isUserTeamLoading;

  if (!isClient || isLoading) {
    return (
      <div className="container mx-auto max-w-4xl py-10">
        <Skeleton className="h-10 w-64 mb-4" />
        <Skeleton className="h-6 w-96 mb-8" />
        <Card className="mb-6"><CardHeader><Skeleton className="h-8 w-48" /></CardHeader><CardContent><Skeleton className="h-20 w-full" /></CardContent></Card>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-5xl py-10 px-4 md:px-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
              <h1 className="text-4xl font-bold font-headline">Volunteer Hub</h1>
              <p className="mt-2 text-muted-foreground text-lg">Connect with local heroes and coordinate community efforts.</p>
          </div>
          {!userProfile?.isVolunteer && (
             <Button size="lg" onClick={handleRegister} disabled={isSubmitting || !location} className="shadow-lg">
                {isSubmitting ? <Loader className="mr-2 h-4 w-4 animate-spin" /> : <HandHeart className="mr-2 h-5 w-5" />}
                {location ? 'Register as Volunteer' : 'Enable Location to Join'}
            </Button>
          )}
      </div>

      {!userProfile?.isVolunteer ? (
        <Card className="bg-primary/5 border-primary/20 text-center py-12 px-6">
          <CardHeader>
              <div className="mx-auto bg-primary/10 p-4 rounded-full w-fit mb-4">
                  <HandHeart className="h-12 w-12 text-primary" />
              </div>
              <CardTitle className="text-3xl">Ready to make a difference?</CardTitle>
              <CardDescription className="text-lg max-w-lg mx-auto">
                  Your neighbors need you. Register as a volunteer to join local teams, help resolve reported issues, and build a better community together.
              </CardDescription>
          </CardHeader>
          <CardContent className="mt-4">
            <Button size="lg" onClick={handleRegister} disabled={isSubmitting || !location}>
              Register as a Community Volunteer
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* User's Current Team Status */}
          <div className="lg:col-span-1 flex flex-col gap-6">
             <Card className="shadow-md overflow-hidden border-primary/20">
                <div className="bg-primary h-2 w-full" />
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle className="flex items-center gap-2">
                            <Users className="h-5 w-5 text-primary" />
                            My Team
                        </CardTitle>
                        {userTeam && <Button variant="ghost" size="sm" onClick={handleLeaveTeam} className="text-destructive hover:bg-destructive/10"><LogOut className="h-4 w-4" /></Button>}
                    </div>
                </CardHeader>
                <CardContent>
                    {userTeam ? (
                        <div className="space-y-6">
                            <div>
                                <h3 className="text-xl font-bold mb-1">{userTeam.name}</h3>
                                <p className="text-muted-foreground text-sm line-clamp-3">{userTeam.description}</p>
                            </div>
                            <div className="space-y-4">
                                <Label className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Team Members</Label>
                                <div className="space-y-2">
                                    {teamMembers?.map(member => (
                                        <div key={member.id} className="flex items-center gap-3 p-2 rounded-lg bg-muted/50 transition-colors">
                                            <Avatar className="h-10 w-10 border shadow-sm">
                                                <AvatarImage src={member.avatarUrl} />
                                                <AvatarFallback className="font-bold">{member.name?.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                            <div className="flex flex-col">
                                                <span className='font-semibold text-sm'>{member.name} {member.id === user.uid && "(You)"}</span>
                                                {member.id === userTeam.leaderId && <span className="text-[10px] text-primary font-bold uppercase">Team Leader</span>}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className='text-center py-10 px-4'>
                            <Users className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
                            <p className="text-muted-foreground mb-6 text-sm">You haven't joined a team yet. Teamwork makes the dream work!</p>
                             <Button onClick={() => setCreateTeamOpen(true)} className="w-full">
                                <PlusCircle className="mr-2 h-4 w-4" /> 
                                Create a New Team
                             </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
          </div>

          {/* Teams Discovery and Volunteers List */}
          <div className="lg:col-span-2 flex flex-col gap-8">
            {!userTeam && (
              <div>
                <h2 className="text-2xl font-bold font-headline mb-4 flex items-center gap-2">
                    <MapPin className="h-6 w-6 text-primary" />
                    Nearby Teams
                </h2>
                <Card className="shadow-sm">
                    <CardContent className="p-0">
                    {nearbyTeams.length > 0 ? (
                        <div className="divide-y">
                            {nearbyTeams.map((team) => (
                                <div key={team.id} className="flex items-center justify-between p-6 hover:bg-muted/30 transition-colors">
                                    <div className="max-w-[70%]">
                                        <p className="font-bold text-lg mb-1">{team.name}</p>
                                        <p className="text-sm text-muted-foreground line-clamp-1">{team.description}</p>
                                        <p className="text-[10px] text-primary font-bold mt-2 uppercase">{team.memberIds.length} Members • {team.distance.toFixed(1)}km away</p>
                                    </div>
                                    <Button size="sm" onClick={() => handleJoinTeam(team.id)}>Join Team</Button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-12 text-center text-muted-foreground">
                            No teams found within {TEAMS_RADIUS_KM}km. Be a pioneer and start the first one!
                        </div>
                    )}
                </CardContent></Card>
              </div>
            )}

            <div>
              <h2 className="text-2xl font-bold font-headline mb-4 flex items-center gap-2">
                  <HandHeart className="h-6 w-6 text-primary" />
                  Local Heroes
              </h2>
              <Card className="shadow-sm">
                  <CardContent className="p-0 max-h-[500px] overflow-auto">
                    {volunteersWithDistance.length > 0 ? (
                        <div className="divide-y">
                            {volunteersWithDistance.map((v) => (
                                <div key={v.id} className="flex items-center gap-4 p-4 hover:bg-muted/30 transition-colors">
                                    <Avatar className="h-12 w-12 border shadow-sm">
                                        <AvatarImage src={v.avatarUrl} />
                                        <AvatarFallback className="font-bold">{v.name?.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1">
                                        <p className="font-bold text-base">{v.name}</p>
                                        <div className="flex items-center gap-2">
                                            {v.isVolunteer && <Badge variant="secondary" className="text-[10px] py-0 px-2 h-4">Active Hero</Badge>}
                                            {v.teamId && <Badge variant="outline" className="text-[10px] py-0 px-2 h-4">On a Team</Badge>}
                                        </div>
                                    </div>
                                    {v.distance !== undefined && (
                                        <span className="text-xs font-bold text-muted-foreground bg-muted px-2 py-1 rounded">
                                            {v.distance.toFixed(1)} km away
                                        </span>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-12 text-center text-muted-foreground">
                            You are the first hero here!
                        </div>
                    )}
              </CardContent></Card>
            </div>
          </div>
        </div>
      )}

      {/* Create Team Dialog */}
      <Dialog open={isCreateTeamOpen} onOpenChange={setCreateTeamOpen}>
        <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
                <DialogTitle className="text-2xl font-headline">Create a Volunteer Team</DialogTitle>
                <DialogDescription>
                    Organize your neighbors. Teams are more effective at tackling large community issues.
                </DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 py-4">
                <div className="grid gap-2">
                    <Label htmlFor="team-name">Team Name</Label>
                    <Input id="team-name" value={newTeamName} onChange={(e) => setNewTeamName(e.target.value)} placeholder="e.g., Downtown Cleanups, Riverside Heroes" />
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="team-desc">Mission Statement</Label>
                    <Textarea id="team-desc" value={newTeamDescription} onChange={(e) => setNewTeamDescription(e.target.value)} placeholder="What is your team's goal?" rows={3} />
                </div>
            </div>
            <DialogFooter>
                <DialogClose asChild>
                    <Button variant="outline">Cancel</Button>
                </DialogClose>
                <Button onClick={handleCreateTeam} disabled={isSubmitting || !newTeamName || !newTeamDescription} className="shadow-md">
                    {isSubmitting && <Loader className="mr-2 h-4 w-4 animate-spin" />}
                    Create Team
                </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
