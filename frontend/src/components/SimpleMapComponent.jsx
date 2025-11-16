import React, { useEffect, useState } from 'react';

/**
 * Simple Map Component using OpenStreetMap static images
 * This is a fallback when Leaflet isn't working correctly
 */
const SimpleMapComponent = ({ providers, center, zoom = 12, height = '400px' }) => {
    const [mapUrl, setMapUrl] = useState('');
    const [markers, setMarkers] = useState([]);

    useEffect(() => {
        if (!providers || providers.length === 0) {
            return;
        }

        // Filter providers with valid coordinates
        const providersWithCoords = providers.filter(p => 
            p.coordinates && 
            p.coordinates.lat && 
            p.coordinates.lng &&
            !isNaN(p.coordinates.lat) &&
            !isNaN(p.coordinates.lng) &&
            // Exclude Fairfax coordinates if we're looking for other locations
            !(p.coordinates.lat === 38.8462 && p.coordinates.lng === -77.3064 && providers.length > 1)
        );

        console.log(`🗺️ SimpleMap: ${providersWithCoords.length} providers with valid coordinates`);

        if (providersWithCoords.length === 0) {
            // Use center if provided
            if (center && center.length === 2) {
                const [lat, lng] = center;
                const url = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.01},${lat - 0.01},${lng + 0.01},${lat + 0.01}&layer=mapnik&marker=${lat},${lng}`;
                setMapUrl(url);
            }
            return;
        }

        // Calculate bounds from all coordinates
        const lats = providersWithCoords.map(p => p.coordinates.lat);
        const lngs = providersWithCoords.map(p => p.coordinates.lng);
        
        const minLat = Math.min(...lats);
        const maxLat = Math.max(...lats);
        const minLng = Math.min(...lngs);
        const maxLng = Math.max(...lngs);

        // Add padding
        const latPadding = (maxLat - minLat) * 0.2 || 0.01;
        const lngPadding = (maxLng - minLng) * 0.2 || 0.01;

        // Create marker query string for each provider
        const markerStrings = providersWithCoords.map((p, index) => {
            const lat = p.coordinates.lat;
            const lng = p.coordinates.lng;
            // Different colors for different markers
            const colors = ['red', 'blue', 'green', 'purple', 'orange'];
            const color = colors[index % colors.length];
            return `${lat},${lng}`;
        }).join('|');

        // Use OpenStreetMap embed with markers
        // We'll use a static image approach or embed iframe
        const bbox = `${minLng - lngPadding},${minLat - latPadding},${maxLng + lngPadding},${maxLat + latPadding}`;
        const centerLat = (minLat + maxLat) / 2;
        const centerLng = (minLng + maxLng) / 2;
        
        // Use OpenStreetMap iframe embed with markers
        const url = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${centerLat},${centerLng}`;
        
        setMapUrl(url);
        setMarkers(providersWithCoords);

        console.log(`🗺️ SimpleMap: Center at [${centerLat.toFixed(6)}, ${centerLng.toFixed(6)}]`);
        console.log(`🗺️ SimpleMap: Bounds: ${bbox}`);
        console.log(`🗺️ SimpleMap: Markers: ${providersWithCoords.length} locations`);
    }, [providers, center]);

    if (!mapUrl && (!providers || providers.length === 0)) {
        return (
            <div style={{
                height,
                width: '100%',
                borderRadius: '8px',
                border: '1px solid #e5e7eb',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#f3f4f6',
                color: '#6b7280'
            }}>
                <div>No map data available</div>
            </div>
        );
    }

    return (
        <div style={{ position: 'relative', height, width: '100%' }}>
            <iframe
                src={mapUrl}
                style={{
                    width: '100%',
                    height: '100%',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px'
                }}
                title="Doctor Locations Map"
            />
            {/* Overlay with provider list */}
            <div style={{
                position: 'absolute',
                top: '10px',
                right: '10px',
                backgroundColor: 'white',
                padding: '12px',
                borderRadius: '8px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                maxHeight: '200px',
                overflowY: 'auto',
                fontSize: '12px',
                zIndex: 1000
            }}>
                <div style={{ fontWeight: 'bold', marginBottom: '8px', color: '#1f2937' }}>
                    📍 Locations ({markers.length})
                </div>
                {markers.slice(0, 5).map((provider, index) => (
                    <div key={index} style={{ marginBottom: '6px', paddingBottom: '6px', borderBottom: index < markers.length - 1 ? '1px solid #e5e7eb' : 'none' }}>
                        <div style={{ fontWeight: '500', color: '#374151' }}>{provider.name}</div>
                        <div style={{ fontSize: '11px', color: '#6b7280' }}>{provider.location || provider.address}</div>
                        <div style={{ fontSize: '10px', color: '#9ca3af' }}>
                            {provider.coordinates?.lat?.toFixed(4)}, {provider.coordinates?.lng?.toFixed(4)}
                        </div>
                    </div>
                ))}
                {markers.length > 5 && (
                    <div style={{ fontSize: '11px', color: '#6b7280', fontStyle: 'italic' }}>
                        +{markers.length - 5} more...
                    </div>
                )}
            </div>
        </div>
    );
};

export default SimpleMapComponent;

