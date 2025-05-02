
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'; // Import Zod for validation

// Define schema for input validation
const QueryParamsSchema = z.object({
  search: z.string().max(100).optional().default(''), // Optional search, max 100 chars
  location: z.string().regex(/^[A-Z]{2}$/).optional().default('US'), // Optional location, expect 2 uppercase letters (e.g., US, GB)
});

// TODO: Implement rate limiting if necessary (e.g., using Upstash Redis or similar)
// Example placeholder:
// import { Ratelimit } from "@upstash/ratelimit";
// import { Redis } from "@upstash/redis";
// const ratelimit = new Ratelimit({
//   redis: Redis.fromEnv(),
//   limiter: Ratelimit.slidingWindow(5, "10 s"), // Limit to 5 requests per 10 seconds per IP
//   analytics: true,
// });


export async function GET(request: NextRequest) {
  // --- Rate Limiting Check (Placeholder) ---
  // const ip = request.ip ?? "127.0.0.1";
  // const { success, limit, reset, remaining } = await ratelimit.limit(ip);
  // if (!success) {
  //   return new NextResponse(JSON.stringify({ error: 'Rate limit exceeded.' }), {
  //     status: 429,
  //     headers: {
  //       'Content-Type': 'application/json',
  //       'X-RateLimit-Limit': limit.toString(),
  //       'X-RateLimit-Remaining': remaining.toString(),
  //       'X-RateLimit-Reset': reset.toString(),
  //     }
  //   });
  // }
  // --- End Rate Limiting Check ---

  // --- Input Validation ---
  const searchParams = request.nextUrl.searchParams;
  const validationResult = QueryParamsSchema.safeParse({
    search: searchParams.get('search'),
    location: searchParams.get('location'),
  });

  if (!validationResult.success) {
    console.error('Invalid query parameters:', validationResult.error.flatten());
    return new NextResponse(JSON.stringify({ error: 'Invalid query parameters.', details: validationResult.error.flatten() }), {
      status: 400, // Bad Request
      headers: {'Content-Type': 'application/json'}
    });
  }

  const { search, location } = validationResult.data; // Use validated data
  // --- End Input Validation ---

  const apiKey = process.env['2050_MATERIALS_API_KEY']; // Access key safely using bracket notation

  if (!apiKey) {
    console.error('Error: 2050_MATERIALS_API_KEY environment variable not set.');
    return new NextResponse(JSON.stringify({ error: 'API key configuration error.' }), {
      status: 500,
      headers: {'Content-Type': 'application/json'}
    });
  }

  try {
    const apiUrl = `https://api.2050-materials.com/v1/products?search=${encodeURIComponent(search)}&location=${location}`;
    console.log(`Fetching from 2050 Materials API: ${apiUrl}`); // Log the URL being fetched

    const apiResponse = await fetch(
      apiUrl,
      {
        headers: {
          'Authorization': `Bearer ${apiKey}` // Use the fetched API key
        }
      }
    )

    console.log(`2050 Materials API Response Status: ${apiResponse.status}`); // Log the status

    if (!apiResponse.ok) {
      // Log the error response body if possible
      const errorText = await apiResponse.text();
      console.error(`2050 Materials API Error (${apiResponse.status}): ${errorText}`);
      throw new Error(`API request failed with status ${apiResponse.status}`);
    }

    const data = await apiResponse.json()
    console.log(`Received ${data?.data?.length || 0} products from 2050 Materials API.`); // Log count

    // --- CORS Handling ---
    // Use NEXT_PUBLIC_APP_URL for allowed origin in production/preview, allow all for local dev
    const allowedOrigin = process.env.NEXT_PUBLIC_APP_URL || (process.env.NODE_ENV === 'development' ? '*' : '');
    const headers = {
      'Content-Type': 'application/json',
      // Only add CORS header if allowedOrigin is set
      ...(allowedOrigin && { 'Access-Control-Allow-Origin': allowedOrigin })
    };
    // --- End CORS Handling ---

    return new NextResponse(JSON.stringify(data), {
      status: 200,
      headers: headers
    })

  } catch (error: any) {
    console.error('Error fetching from 2050 Materials API:', error);
    return new NextResponse(JSON.stringify({ error: `API request failed: ${error.message}` }), {
      status: 500,
      headers: {'Content-Type': 'application/json'}
    })
  }
}
