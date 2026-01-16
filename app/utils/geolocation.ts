export interface LocationData {
  latitude: number;
  longitude: number;
  address?: string;
  error?: string;
}

/**
 * Get current geolocation coordinates
 */
export async function getCurrentLocation(): Promise<LocationData> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve({
        latitude: 0,
        longitude: 0,
        error: "Geolocation is not supported by your browser",
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        
        // Try to get address from coordinates using reverse geocoding
        let address: string | undefined;
        try {
          address = await getAddressFromCoordinates(latitude, longitude);
        } catch (error) {
          console.warn("Failed to get address:", error);
          // Fallback to coordinates if address lookup fails
          address = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
        }

        resolve({
          latitude,
          longitude,
          address,
        });
      },
      (error) => {
        resolve({
          latitude: 0,
          longitude: 0,
          error: error.message || "Failed to get location",
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  });
}

/**
 * Get address from coordinates using Google Maps Geocoding API
 * Note: This uses a free reverse geocoding service. For production, you may want to use Google Maps API with an API key.
 */
async function getAddressFromCoordinates(
  latitude: number,
  longitude: number
): Promise<string> {
  try {
    // Using OpenStreetMap Nominatim (free, no API key required)
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
      {
        headers: {
          "User-Agent": "GeoCamera/1.0",
        },
      }
    );

    if (!response.ok) {
      throw new Error("Geocoding service unavailable");
    }

    const data = await response.json();
    
    if (data.address) {
      const addr = data.address;
      // Try to build a readable address
      const parts: string[] = [];
      
      if (addr.road) parts.push(addr.road);
      if (addr.house_number) parts.push(addr.house_number);
      if (addr.city || addr.town || addr.village) {
        parts.push(addr.city || addr.town || addr.village);
      }
      if (addr.country) parts.push(addr.country);
      
      return parts.length > 0 
        ? parts.join(", ") 
        : `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
    }

    return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
  } catch (error) {
    // Fallback to coordinates
    return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
  }
}

/**
 * Format date and time for watermark
 */
export function formatDateTime(date: Date = new Date()): string {
  const options: Intl.DateTimeFormatOptions = {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  };
  
  return date.toLocaleString("en-US", options);
}

