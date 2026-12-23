const EARTH_RADIUS_M = 6371000;

function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Compute great-circle distance in meters between two lat/lng points using Haversine formula.
 */
export function calculateDistanceMeters(lat1, lng1, lat2, lng2) {
  if ([lat1, lng1, lat2, lng2].some((v) => typeof v !== 'number' || Number.isNaN(v))) {
    return 0;
  }
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_M * c;
}

/**
 * Calculate total distance across an ordered array of { lat, lng } points.
 */
export function calculatePathDistanceMeters(points = []) {
  if (!Array.isArray(points) || points.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    total += calculateDistanceMeters(points[i - 1].lat, points[i - 1].lng, points[i].lat, points[i].lng);
  }
  return total;
}

/**
 * Parse a coordinate string like "37.7749, -122.4194" or "37.7749 -122.4194".
 * Returns { lat, lng } or null if not valid coordinates.
 */
export function parseCoordinateInput(input) {
  if (!input || typeof input !== 'string') return null;
  const match = input.trim().match(/^(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (!match) return null;
  const lat = Number.parseFloat(match[1]);
  const lng = Number.parseFloat(match[2]);
  if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null;
  }
  return { lat, lng };
}

/**
 * Convert an OSRM step maneuver into a readable turn-by-turn instruction & icon type.
 */
export function formatOsrmStep(step) {
  const maneuver = step?.maneuver || {};
  const type = maneuver.type || 'continue';
  const modifier = maneuver.modifier || '';
  const roadName = step?.name ? ` onto ${step.name}` : '';
  const exit = maneuver.exit ? ` (exit ${maneuver.exit})` : '';

  const bearingToCompass = (deg) => {
    if (typeof deg !== 'number') return '';
    const dirs = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
    return dirs[Math.round(((deg % 360) / 45)) % 8];
  };

  let instruction = 'Continue';
  let iconType = 'straight';

  switch (type) {
    case 'depart': {
      const dir = bearingToCompass(maneuver.bearing_after);
      instruction = `Head ${dir || 'straight'}${step?.name ? ` on ${step.name}` : ''}`;
      iconType = 'depart';
      break;
    }
    case 'arrive':
      instruction = step?.name ? `Arrive at ${step.name}` : 'Arrive at your destination';
      iconType = 'arrive';
      break;
    case 'roundabout':
    case 'rotary':
      instruction = `At the roundabout, take exit${exit ? ` ${maneuver.exit}` : ''}${roadName}`;
      iconType = 'roundabout';
      break;
    case 'exit roundabout':
    case 'exit rotary':
      instruction = `Exit the roundabout${roadName}`;
      iconType = 'roundabout';
      break;
    case 'fork':
      instruction = `Keep ${modifier.includes('left') ? 'left' : 'right'} at the fork${roadName}`;
      iconType = modifier.includes('left') ? 'turn-left' : 'turn-right';
      break;
    case 'merge':
      instruction = `Merge ${modifier ? `${modifier} ` : ''}${roadName}`.trim();
      iconType = modifier.includes('left') ? 'turn-left' : 'turn-right';
      break;
    case 'on ramp':
    case 'off ramp':
      instruction = `Take the ramp ${modifier ? `${modifier} ` : ''}${roadName}`.trim();
      iconType = modifier.includes('left') ? 'turn-left' : 'turn-right';
      break;
    case 'turn':
    case 'end of road':
    case 'new name':
    case 'continue':
    default: {
      if (modifier === 'uturn') {
        instruction = `Make a U-turn${roadName}`;
        iconType = 'uturn';
      } else if (modifier === 'sharp left' || modifier === 'left' || modifier === 'slight left') {
        const label = modifier === 'slight left' ? 'Turn slight left' : modifier === 'sharp left' ? 'Turn sharp left' : 'Turn left';
        instruction = `${label}${roadName}`;
        iconType = 'turn-left';
      } else if (modifier === 'sharp right' || modifier === 'right' || modifier === 'slight right') {
        const label = modifier === 'slight right' ? 'Turn slight right' : modifier === 'sharp right' ? 'Turn sharp right' : 'Turn right';
        instruction = `${label}${roadName}`;
        iconType = 'turn-right';
      } else {
        instruction = `Continue straight${roadName}`;
        iconType = 'straight';
      }
      break;
    }
  }

  return {
    instruction,
    iconType,
    distance: step?.distance || 0,
    duration: step?.duration || 0,
    name: step?.name || '',
    location: maneuver.location ? [maneuver.location[1], maneuver.location[0]] : null,
  };
}
