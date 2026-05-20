import { GOOGLE_MAPS_API_KEY, GOOGLE_ROUTES_BASE_URL, API_TIMEOUTS } from './config';
import type { GeoLocation } from '@/services/agents/types';

export async function fetchGeocoding(address: string): Promise<GeoLocation | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUTS.default);

  try {
    console.log(`[GoogleMapsAPI] 📡 Fetching Geocoding for address: "${address}"`);
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${GOOGLE_MAPS_API_KEY}`,
      { signal: controller.signal }
    );

    if (!response.ok) {
      throw new Error(`Geocoding API error: ${response.status}`);
    }

    const data = await response.json();
    if (data.status === 'OK' && data.results.length > 0) {
      const location = data.results[0].geometry.location;
      console.log(`[GoogleMapsAPI] ✅ Geocoding Success: Lat ${location.lat}, Lng ${location.lng}`);
      return {
        latitude: location.lat,
        longitude: location.lng,
        name: data.results[0].formatted_address,
      };
    }
    return null;
  } catch (error) {
    console.error('[GoogleMapsAPI] Geocoding failed:', error);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchRoutesTraffic(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number
): Promise<{ standardDurationSeconds: number; trafficDurationSeconds: number } | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUTS.default);

  try {
    console.log(`[GoogleMapsAPI] 🚦 Fetching Routes Traffic from (${originLat}, ${originLng}) to (${destLat}, ${destLng})`);
    const response = await fetch(
      `${GOOGLE_ROUTES_BASE_URL}/directions/v2:computeRoutes`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': GOOGLE_MAPS_API_KEY,
          'X-Goog-FieldMask': 'routes.duration,routes.staticDuration',
        },
        body: JSON.stringify({
          origin: {
            location: {
              latLng: {
                latitude: originLat,
                longitude: originLng,
              },
            },
          },
          destination: {
            location: {
              latLng: {
                latitude: destLat,
                longitude: destLng,
              },
            },
          },
          travelMode: 'DRIVE',
          routingPreference: 'TRAFFIC_AWARE',
        }),
        signal: controller.signal,
      }
    );

    if (!response.ok) {
      throw new Error(`Routes API error: ${response.status}`);
    }

    const data = await response.json();
    if (data.routes && data.routes.length > 0) {
      const route = data.routes[0];
      const durationStr = route.duration || '0s';
      const staticDurationStr = route.staticDuration || '0s';
      
      console.log(`[GoogleMapsAPI] ✅ Routes Success: Traffic=${durationStr}, Standard=${staticDurationStr}`);
      return {
        trafficDurationSeconds: parseInt(durationStr.replace('s', ''), 10),
        standardDurationSeconds: parseInt(staticDurationStr.replace('s', ''), 10),
      };
    }
    return null;
  } catch (error) {
    console.error('[GoogleMapsAPI] Routes Traffic failed:', error);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
