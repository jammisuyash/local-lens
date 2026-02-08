'use client';

import 'mapbox-gl/dist/mapbox-gl.css';
import { useState, useMemo } from 'react';
import Map, { Marker, Popup } from 'react-map-gl';
import type { PostWithDistance } from '@/lib/types';
import { getPinColor } from '@/lib/utils';
import MapPopup from './map-popup';
import { Pin, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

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
    const [mapError, setMapError] = useState<boolean>(false);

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

    // Handle token error from Mapbox GL JS runtime
    const onMapError = (e: any) => {
        // Log the error but don't crash the component
        console.warn('Mapbox error encountered. This may be due to token domain restrictions.');
        setMapError(true);
    };

    if (!mapboxToken || mapboxToken.length < 10 || mapError) {
        return (
            <div className="flex h-full w-full items-center justify-center bg-muted/50 rounded-[2rem] border-2 border-dashed border-slate-200 p-8">
                <div className="text-center max-w-sm">
                    <div className="bg-amber-50 p-4 rounded-full w-fit mx-auto mb-4">
                        <AlertCircle className="h-8 w-8 text-amber-600" />
                    </div>
                    <p className="font-black text-slate-900 mb-2">Map Connection Issue</p>
                    <p className="text-sm text-slate-500 mb-4">
                        There was a problem authenticating with Mapbox. This usually means the API token is restricted or invalid for this domain.
                    </p>
                    <Alert variant="default" className="text-left bg-white border-slate-200">
                        <AlertTitle className="text-xs font-bold uppercase">Developer Note</AlertTitle>
                        <AlertDescription className="text-xs">
                            To fix this, go to Mapbox.com, create a Public Access Token, and add it to your <code>.env</code> file as <code>NEXT_PUBLIC_MAPBOX_TOKEN</code>.
                        </AlertDescription>
                    </Alert>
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
                onError={onMapError}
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
