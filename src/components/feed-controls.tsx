'use client';

import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { SortType, ViewType } from '@/lib/types';
import { ListFilter, Clock, ThumbsUp, MapPin, List, Map } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ToggleGroup, ToggleGroupItem } from './ui/toggle-group';

interface FeedControlsProps {
  sortType: SortType;
  onSortChange: (sortType: SortType) => void;
  viewType: ViewType;
  onViewChange: (viewType: ViewType) => void;
  isGlobalFeed?: boolean;
}

export default function FeedControls({ sortType, onSortChange, viewType, onViewChange, isGlobalFeed }: FeedControlsProps) {
  const currentSortType = isGlobalFeed && sortType === 'distance' ? 'priority' : sortType;
  return (
    <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold tracking-tight font-headline">{isGlobalFeed ? 'Global Feed' : 'Nearby Posts'}</h1>
            <ToggleGroup type="single" value={viewType} onValueChange={(value) => value && onViewChange(value as ViewType)} size="sm">
                <ToggleGroupItem value="list" aria-label="List view">
                    <List className="h-4 w-4"/>
                </ToggleGroupItem>
                <ToggleGroupItem value="map" aria-label="Map view">
                    <Map className="h-4 w-4"/>
                </ToggleGroupItem>
            </ToggleGroup>
        </div>
      <Tabs value={currentSortType} onValueChange={(value) => onSortChange(value as SortType)}>
        <TabsList className="grid w-full grid-cols-2 sm:w-auto sm:grid-cols-4">
          <TabsTrigger value="priority" className="flex items-center gap-2">
            <ListFilter className="h-4 w-4" />
            Priority
          </TabsTrigger>
          <TabsTrigger value="latest" className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Latest
          </TabsTrigger>
          <TabsTrigger value="upvotes" className="flex items-center gap-2">
            <ThumbsUp className="h-4 w-4" />
            Upvotes
          </TabsTrigger>
          <TabsTrigger value="distance" className={cn("flex items-center gap-2", isGlobalFeed && "cursor-not-allowed opacity-50")}>
            <MapPin className="h-4 w-4" />
            Distance
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  );
}
