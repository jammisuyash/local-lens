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
    <div className="mb-8 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-5">
            <h1 className="text-2xl font-black tracking-tight font-headline text-slate-900">{isGlobalFeed ? 'Global Feed' : 'Local Feed'}</h1>
            <div className="bg-secondary/50 p-1 rounded-full border border-slate-200/50">
              <ToggleGroup type="single" value={viewType} onValueChange={(value) => value && onViewChange(value as ViewType)} size="sm">
                  <ToggleGroupItem value="list" aria-label="List view" className="rounded-full data-[state=on]:bg-white data-[state=on]:shadow-sm">
                      <List className="h-3.5 w-3.5"/>
                  </ToggleGroupItem>
                  <ToggleGroupItem value="map" aria-label="Map view" className="rounded-full data-[state=on]:bg-white data-[state=on]:shadow-sm">
                      <Map className="h-3.5 w-3.5"/>
                  </ToggleGroupItem>
              </ToggleGroup>
            </div>
        </div>
      <Tabs value={currentSortType} onValueChange={(value) => onSortChange(value as SortType)} className="w-full sm:w-auto">
        <TabsList className="grid grid-cols-2 sm:flex bg-secondary/50 rounded-full h-10 p-1 border border-slate-200/50">
          <TabsTrigger value="priority" className="rounded-full h-8 px-4 text-xs font-bold data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all">
            <ListFilter className="h-3 w-3 mr-1.5" />
            Priority
          </TabsTrigger>
          <TabsTrigger value="latest" className="rounded-full h-8 px-4 text-xs font-bold data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all">
            <Clock className="h-3 w-3 mr-1.5" />
            Latest
          </TabsTrigger>
          <TabsTrigger value="upvotes" className="rounded-full h-8 px-4 text-xs font-bold data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all">
            <ThumbsUp className="h-3 w-3 mr-1.5" />
            Hot
          </TabsTrigger>
          <TabsTrigger 
            value="distance" 
            disabled={isGlobalFeed}
            className={cn(
              "rounded-full h-8 px-4 text-xs font-bold data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all",
              isGlobalFeed && "hidden sm:inline-flex opacity-30"
            )}
          >
            <MapPin className="h-3 w-3 mr-1.5" />
            Nearby
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  );
}