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
    <div className="mb-10 flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center bg-white p-5 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100">
        <div className="flex items-center gap-6">
            <div className="flex flex-col">
              <span className="text-[10px] font-black uppercase tracking-widest text-primary mb-1">DISCOVER</span>
              <h1 className="text-3xl font-black tracking-tighter font-headline text-slate-900">
                {isGlobalFeed ? 'Global Feed' : 'Local Nearby'}
              </h1>
            </div>
            <div className="bg-slate-50 p-1.5 rounded-full border border-slate-200/50 flex items-center">
              <ToggleGroup type="single" value={viewType} onValueChange={(value) => value && onViewChange(value as ViewType)} size="sm">
                  <ToggleGroupItem value="list" aria-label="List view" className="rounded-full h-8 w-10 data-[state=on]:bg-white data-[state=on]:shadow-md data-[state=on]:text-primary transition-all">
                      <List className="h-4 w-4"/>
                  </ToggleGroupItem>
                  <ToggleGroupItem value="map" aria-label="Map view" className="rounded-full h-8 w-10 data-[state=on]:bg-white data-[state=on]:shadow-md data-[state=on]:text-primary transition-all">
                      <Map className="h-4 w-4"/>
                  </ToggleGroupItem>
              </ToggleGroup>
            </div>
        </div>
        
      <Tabs value={currentSortType} onValueChange={(value) => onSortChange(value as SortType)} className="w-full lg:w-auto">
        <TabsList className="grid grid-cols-2 sm:flex bg-slate-50 rounded-full h-12 p-1.5 border border-slate-200/50">
          <TabsTrigger value="priority" className="rounded-full h-9 px-5 text-xs font-black uppercase tracking-tight data-[state=active]:bg-white data-[state=active]:shadow-md data-[state=active]:text-primary transition-all">
            <ListFilter className="h-3.5 w-3.5 mr-2" />
            AI Sort
          </TabsTrigger>
          <TabsTrigger value="latest" className="rounded-full h-9 px-5 text-xs font-black uppercase tracking-tight data-[state=active]:bg-white data-[state=active]:shadow-md data-[state=active]:text-primary transition-all">
            <Clock className="h-3.5 w-3.5 mr-2" />
            New
          </TabsTrigger>
          <TabsTrigger value="upvotes" className="rounded-full h-9 px-5 text-xs font-black uppercase tracking-tight data-[state=active]:bg-white data-[state=active]:shadow-md data-[state=active]:text-primary transition-all">
            <ThumbsUp className="h-3.5 w-3.5 mr-2" />
            Trending
          </TabsTrigger>
          <TabsTrigger 
            value="distance" 
            disabled={isGlobalFeed}
            className={cn(
              "rounded-full h-9 px-5 text-xs font-black uppercase tracking-tight data-[state=active]:bg-white data-[state=active]:shadow-md data-[state=active]:text-primary transition-all",
              isGlobalFeed && "hidden sm:inline-flex opacity-30"
            )}
          >
            <MapPin className="h-3.5 w-3.5 mr-2" />
            Closer
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  );
}