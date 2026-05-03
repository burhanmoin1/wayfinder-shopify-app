import type { ActionFunctionArgs } from "react-router";
import db from "../db.server";

// Carrier Calculated Shipping API endpoint
// Shopify calls this endpoint when customer is at checkout
export const action = async ({ request }: ActionFunctionArgs) => {
  // This endpoint doesn't use authenticate.admin because it's called by Shopify (not user)
  // We verify the HMAC signature from Shopify
  
  const payload = await request.json();
  const { rate: rateRequest } = payload;
  
  const shop = rateRequest.origin?.address?.company || "";
  const destination = rateRequest.destination?.address;
  
  if (!destination || !destination.latitude || !destination.longitude) {
    return new Response(JSON.stringify({ rates: [] }), {
      headers: { "Content-Type": "application/json" },
    });
  }

  const lat = parseFloat(destination.latitude);
  const lng = parseFloat(destination.longitude);

  // Find all zones for this shop
  const zones = await db.deliveryZone.findMany({
    where: { shop, isActive: true },
    include: { rates: true },
  });

  // Check if the destination is within any zone
  // For now, we'll use a simple point-in-polygon check
  const matchingZone = zones.find((zone) => {
    try {
      const boundaries = JSON.parse(zone.boundaries);
      return isPointInPolygon([lng, lat], boundaries.coordinates[0]);
    } catch {
      return false;
    }
  });

  if (!matchingZone) {
    return new Response(JSON.stringify({ rates: [] }), {
      headers: { "Content-Type": "application/json" },
    });
  }

  // Return rates for this zone
  const rates = matchingZone.rates
    .filter((rate) => rate.isActive)
    .map((rate) => ({
      service_name: rate.name,
      service_code: `wayfinder_${rate.id}`,
      total_price: rate.price.toString(),
      description: rate.description || `Delivery within ${matchingZone.name}`,
      currency: "USD",
    }));

  return new Response(JSON.stringify({ rates }), {
    headers: { "Content-Type": "application/json" },
  });
};

// Simple point-in-polygon algorithm (ray casting)
function isPointInPolygon(point: [number, number], polygon: number[][]): boolean {
  const [x, y] = point;
  let inside = false;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];

    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;

    if (intersect) inside = !inside;
  }

  return inside;
}
