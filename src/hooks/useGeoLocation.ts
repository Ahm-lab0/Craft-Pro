// app/hooks/useGeoLocation.ts
"use client";

import { useEffect, useState } from 'react';

type GeoLocation = {
  lat: number | null; // Initialize with null
  lng: number | null; // Initialize with null
  country?: string;
  city?: string;
  error?: string;
};

export function useGeoLocation() {
  const [location, setLocation] = useState<GeoLocation>({ lat: null, lng: null }); // Start with null coordinates
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setLocation(prev => ({ ...prev, error: "Geolocation not supported" }));
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          // Ensure coordinates are valid before fetching
          if (typeof latitude !== 'number' || typeof longitude !== 'number') {
             throw new Error("Invalid coordinates received from geolocation.");
          }

          // Fetch reverse geocoding data from the API route
          const reverseGeo = await fetch(`/api/reverse-geocode?lat=${latitude}&lng=${longitude}`);
          if (!reverseGeo.ok) {
              const errorData = await reverseGeo.json().catch(() => ({})); // Try to get error details
              throw new Error(errorData.error || `Reverse geocoding failed with status ${reverseGeo.status}`);
          }
          const { country, city } = await reverseGeo.json();

          setLocation({ lat: latitude, lng: longitude, country, city });

        } catch (fetchError: any) {
            console.error("Reverse geocoding error:", fetchError);
            // Update state with coordinates but include the fetch error
            setLocation({ lat: latitude, lng: longitude, error: `Could not determine location details: ${fetchError.message}` });
        } finally {
             setLoading(false);
        }
      },
      (geoError) => {
        console.error("Geolocation error:", geoError);
        // Map common geolocation errors to user-friendly messages
        let errorMessage = geoError.message;
        if (geoError.code === geoError.PERMISSION_DENIED) {
            errorMessage = "Geolocation permission denied. Please enable location services in your browser settings.";
        } else if (geoError.code === geoError.POSITION_UNAVAILABLE) {
            errorMessage = "Location information is unavailable.";
        } else if (geoError.code === geoError.TIMEOUT) {
            errorMessage = "The request to get user location timed out.";
        }
        setLocation(prev => ({ ...prev, error: errorMessage }));
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 } // Add maximumAge
    );
  }, []); // Empty dependency array ensures this runs once on mount

  return { ...location, loading };
}
