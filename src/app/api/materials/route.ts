import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const search = searchParams.get('search') || ''
  const location = searchParams.get('location') || 'US'

  const apiKey = process.env['2050_MATERIALS_API_KEY']; // Access key safely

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

    // **IMPORTANT**: Replace 'https://yourdomain.com' with your actual frontend domain
    //               or use '*' for development (less secure). Consider making this configurable.
    const allowedOrigin = process.env.NEXT_PUBLIC_APP_URL || '*'; // Use App URL or '*' as fallback

    return new NextResponse(JSON.stringify(data), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': allowedOrigin // Use configured origin
      }
    })

  } catch (error: any) {
    console.error('Error fetching from 2050 Materials API:', error);
    return new NextResponse(JSON.stringify({ error: `API request failed: ${error.message}` }), {
      status: 500,
      headers: {'Content-Type': 'application/json'}
    })
  }
}
