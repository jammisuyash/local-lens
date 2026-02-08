
'use client';

import 'mapbox-gl/dist/mapbox-gl.css';
import { useState, useMemo } from 'react';
import Map, { Marker, Popup } from 'react-map-gl';
import type { PostWithDistance } from '@/lib/types';
import { getPinColor } from '@/lib/utils';
import MapPopup from './map-popup';
import { Pin } from 'lucide-react';

interface MapViewProps {
    posts: PostWithDistance[];
    initialViewState: {
        latitude: number;
        longitude: number;
        zoom: number;
    }
}

export default function MapView({ posts, initialViewState }: MapViewProps) {
    const [selectedPost, setSelectedPost] = useState<PostWithDistance | null>(null);

    const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    
    const markers = useMemo(() => posts.map(post => (
        <Marker
            key={post.id}
            longitude={post.lng}
            latitude={post.lat}
            anchor="bottom"
            onClick={e => {
                e.originalEvent.stopPropagation();
                setSelectedPost(post);
            }}
        >
            <Pin 
              className="h-8 w-8 cursor-pointer transition-transform hover:scale-110" 
              style={{ color: getPinColor(post), filter: 'drop-shadow(0px 2px 4px rgba(0,0,0,0.3))' }} 
              fill={getPinColor(post)} 
            />
        </Marker>
    )), [posts]);

    if (!mapboxToken || mapboxToken === '') {
        return (
            <div className="flex h-full w-full items-center justify-center bg-muted/50 rounded-[2rem] border-2 border-dashed border-slate-200">
                <div className="text-center p-6">
                    <p className="font-black text-slate-900 mb-2">Map Configuration Required</p>
                    <p className="text-sm text-slate-500 max-w-xs">Please add a valid Mapbox token to your environment to see the community map.</p>
                </div>
            </div>
        )
    }

    return (
        <div className="w-full h-full relative group">
            <Map
                initialViewState={initialViewState}
                style={{width: '100%', height: '100%'}}
                mapStyle="mapbox://styles/mapbox/streets-v12"
                mapboxAccessToken={mapboxToken}
            >
                {markers}

                {selectedPost && (
                    <Popup
                        anchor="top"
                        longitude={selectedPost.lng}
                        latitude={selectedPost.lat}
                        onClose={() => setSelectedPost(null)}
                        closeOnClick={false}
                        offset={25}
                        className="z-50"
                    >
                        <MapPopup post={selectedPost} />
                    </Popup>
                )}
            </Map>
        </div>
    )
}
