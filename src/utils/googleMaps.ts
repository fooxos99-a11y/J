export type MapLocation = {
  latitude: number | null | undefined;
  longitude: number | null | undefined;
};

function toLocation(match: RegExpMatchArray | null): MapLocation | null {
  if (!match) return null;
  const latitude = Number(match[1]);
  const longitude = Number(match[2]);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;
  return { latitude, longitude };
}

export function parseGoogleMapsLocation(value: string): MapLocation | null {
  let decoded = value.trim();
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    return null;
  }
  return (
    toLocation(decoded.match(/@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/)) ??
    toLocation(decoded.match(/[?&](?:q|query)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/)) ??
    toLocation(decoded.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/)) ??
    toLocation(decoded.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/))
  );
}

export function formatMapLocation(location: MapLocation) {
  const latitude = location.latitude;
  const longitude = location.longitude;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return "";
  }
  return `${Number(latitude).toFixed(8)},${Number(longitude).toFixed(8)}`;
}

export function getGoogleMapsUrl(location: MapLocation) {
  return `https://www.google.com/maps?q=${formatMapLocation(location)}`;
}

export function getGoogleMapsEmbedUrl(location: MapLocation) {
  return `${getGoogleMapsUrl(location)}&z=17&output=embed`;
}
