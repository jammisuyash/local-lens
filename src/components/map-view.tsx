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
            <Pin className="h-8 w-8" style={{ color: getPinColor(post), filter: 'drop-shadow(0px 2px 4px rgba(0,0,0,0.5))' }} fill={getPinColor(post)} />
        </Marker>
    )), [posts]);

    if (!mapboxToken) {
        return (
            <div className="flex h-full w-full items-center justify-center bg-muted">
                <div className="text-center">
                    <p className="font-semibold text-destructive">Mapbox Token Missing</p>
                    <p className="text-sm text-muted-foreground">Please add a Mapbox token to your .env file to display the map.</p>
                </div>
            </div>
        )
    }

    return (
        <Map
            initialViewState={initialViewState}
            style={{width: '100%', height: '100%'}}
            mapStyle="mapbox://styles/mapbox/streets-v12"
            mapboxAccessToken={mapboxToken}
            onLoad={map => {
                map.addControl(new (Map as any).NavigationControl(), 'top-right');
            }}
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
                >
                    <MapPopup post={selectedPost} />
                </Popup>
            )}
        </Map>
    )
}
