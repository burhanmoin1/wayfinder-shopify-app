import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import db from "../db.server";

// GET /api/rates?zoneId=xxx - Get rates for a zone
export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;
  
  const url = new URL(request.url);
  const zoneId = url.searchParams.get("zoneId");

  const rates = await db.rate.findMany({
    where: { 
      zone: { shop },
      ...(zoneId && { zoneId }),
    },
    orderBy: { createdAt: "desc" },
  });

  return { rates };
};

// POST/PUT/DELETE /api/rates - Manage rates
export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;

  if (request.method === "POST") {
    const data = await request.json();
    
    // Verify zone belongs to this shop
    const zone = await db.deliveryZone.findFirst({
      where: { id: data.zoneId, shop },
    });
    
    if (!zone) {
      return new Response(JSON.stringify({ error: "Zone not found" }), { status: 404, headers: { "Content-Type": "application/json" } });
    }
    
    const rate = await db.rate.create({
      data: {
        zoneId: data.zoneId,
        name: data.name,
        price: data.price,
        description: data.description,
        minOrderValue: data.minOrderValue,
        maxOrderValue: data.maxOrderValue,
      },
    });

    return { rate, success: true };
  }

  if (request.method === "PUT") {
    const data = await request.json();
    
    const rate = await db.rate.updateMany({
      where: { 
        id: data.id,
        zone: { shop },
      },
      data: {
        name: data.name,
        price: data.price,
        description: data.description,
        minOrderValue: data.minOrderValue,
        maxOrderValue: data.maxOrderValue,
        isActive: data.isActive,
      },
    });

    return { rate, success: true };
  }

  if (request.method === "DELETE") {
    const data = await request.json();
    
    await db.rate.deleteMany({
      where: { 
        id: data.id,
        zone: { shop },
      },
    });

    return { success: true };
  }

  return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: { "Content-Type": "application/json" } });
};
