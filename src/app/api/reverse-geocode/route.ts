// app/api/reverse-geocode/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const lat = req.nextUrl.searchParams.get('lat');
  const lng = req.nextUrl.searchParams.get('lng');

  // Basic validation for lat/lng
  if (!lat || !lng || isNaN(parseFloat(lat)) || isNaN(parseFloat(lng))) {
    return NextResponse.json(
      { error: "Invalid or missing latitude/longitude parameters." },
      { status: 400 } // Bad Request
    );
  }

  try {
    console.log(`Reverse Geocoding Request: lat=${lat}, lng=${lng}`);
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
      {
        // Add a User-Agent header as required by Nominatim's usage policy
        headers: {
          'User-Agent': 'QuoteCraftPro/1.0 (yourappdomain.com)' // Replace with your app info
        }
      }
    );

    if (!response.ok) {
        const errorText = await response.text();
        console.error(`Nominatim API Error (${response.status}): ${errorText}`);
        throw new Error(`Nominatim API request failed with status ${response.status}`);
    }

    const data = await response.json();
    console.log("Nominatim Response Data:", data); // Log the response for debugging

    // Handle cases where address might be missing or structured differently
    const address = data?.address;
    if (!address) {
       console.warn("Nominatim response missing 'address' object.");
       // Return default values or indicate missing data
       return NextResponse.json({ country: null, city: null });
    }

    const country = address.country || null;
    // Prioritize city, then town, then village, etc.
    const city = address.city || address.town || address.village || address.county || null;

    console.log(`Reverse Geocoding Result: Country=${country}, City=${city}`);
    return NextResponse.json({ country, city });

  } catch (error: any) {
    console.error("Reverse geocoding error:", error);
    return NextResponse.json(
      { error: `Reverse geocoding failed: ${error.message}` },
      { status: 500 } // Internal Server Error
    );
  }
}
