import { Alert, Linking, Platform } from 'react-native';
import * as Location from 'expo-location';

export interface OwnerLocationResult {
  lat: number;
  lon: number;
  address: string;
  place: string;
  city: string;
  state: string;
  pincode: string;
}

// Retrieve exact current position of owner via GPS + Reverse Geocode
export async function getExactOwnerLocation(
  t?: (k: any, p?: Record<string, string>) => string
): Promise<OwnerLocationResult | null> {
  const tr = t || ((k: string) => k);
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        tr('location_permission_required'),
        tr('allow_location_permission_owner')
      );
      return null;
    }

    let latitude: number | null = null;
    let longitude: number | null = null;

    try {
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Highest,
      });
      if (pos?.coords) {
        latitude = pos.coords.latitude;
        longitude = pos.coords.longitude;
      }
    } catch {
      try {
        const lastKnown = await Location.getLastKnownPositionAsync();
        if (lastKnown?.coords) {
          latitude = lastKnown.coords.latitude;
          longitude = lastKnown.coords.longitude;
        }
      } catch {}
    }

    // Fallback to IP if GPS is not ready/available
    if (latitude === null || longitude === null) {
      try {
        const ipRes = await fetch('https://ipapi.co/json/');
        if (ipRes.ok) {
          const ipData = await ipRes.json();
          if (ipData.latitude && ipData.longitude) {
            latitude = Number(ipData.latitude);
            longitude = Number(ipData.longitude);
          }
        }
      } catch {}
    }

    if (latitude === null || longitude === null) {
      Alert.alert(tr('location_error'), tr('unable_retrieve_location_gps'));
      return null;
    }

    // Reverse geocode to exact street, locality, city, state & pincode
    let place = '';
    let pincode = '';
    let city = '';
    let state = '';
    let formattedAddress = '';

    try {
      const geocoded = await Location.reverseGeocodeAsync({ latitude, longitude });
      if (geocoded && geocoded.length > 0) {
        const g = geocoded[0];
        const streetParts = [g.name, g.street].filter(Boolean);
        const street = Array.from(new Set(streetParts)).join(', ');
        const district = g.district || g.subregion || '';
        city = g.city || g.subregion || '';
        state = g.region || '';
        pincode = g.postalCode || '';
        place = street || district || city || 'Current Location';

        const parts = [
          street,
          district && district !== street ? district : '',
          city && city !== district ? city : '',
          state,
          pincode ? `PIN: ${pincode}` : '',
        ].filter(Boolean);

        if (parts.length > 0) {
          formattedAddress = parts.join(', ');
        }
      }
    } catch (err) {
      console.warn('Expo reverseGeocode error:', err);
    }

    if (!formattedAddress) {
      try {
        const revRes = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`,
          { headers: { 'User-Agent': 'RenntoApp/1.0' } }
        );
        if (revRes.ok) {
          const revData = await revRes.json();
          const addr = revData.address || {};
          place =
            addr.building ||
            addr.house_number ||
            addr.road ||
            addr.suburb ||
            addr.neighbourhood ||
            addr.residential ||
            addr.city_district ||
            'Current Location';
          pincode = addr.postcode || '';
          city = addr.city || addr.town || addr.county || '';
          state = addr.state || '';

          const parts = [
            addr.road || place,
            addr.suburb || addr.neighbourhood,
            city,
            state,
            pincode ? `PIN: ${pincode}` : '',
          ].filter(Boolean);

          if (parts.length > 0) {
            formattedAddress = parts.join(', ');
          }
        }
      } catch (err) {
        console.warn('OSM reverseGeocode error:', err);
      }
    }

    if (!formattedAddress) {
      formattedAddress = `${place || 'Current Location'} (Lat: ${latitude.toFixed(4)}, Lon: ${longitude.toFixed(4)})`;
    }

    return {
      lat: latitude,
      lon: longitude,
      address: formattedAddress,
      place: place || 'Current Location',
      city,
      state,
      pincode,
    };
  } catch (err) {
    console.warn('getExactOwnerLocation error:', err);
    return null;
  }
}

export async function openLocationInMaps(lat: number, lon: number, place: string): Promise<void> {
  const label = encodeURIComponent(place || 'Hostel Location');
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
  const geoUrl = `geo:${lat},${lon}?q=${lat},${lon}(${label})`;

  try {
    const canOpenGeo = Platform.OS === 'android' ? await Linking.canOpenURL(geoUrl).catch(() => false) : false;
    if (canOpenGeo) {
      await Linking.openURL(geoUrl);
    } else {
      await Linking.openURL(googleMapsUrl);
    }
  } catch {
    await Linking.openURL(googleMapsUrl);
  }
}
