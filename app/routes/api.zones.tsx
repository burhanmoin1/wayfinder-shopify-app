import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import db from "../db.server";

// GET /api/zones - List all zones for the shop
export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;

  const zones = await db.deliveryZone.findMany({
    where: { shop },
    include: { rates: true },
    orderBy: { createdAt: "desc" },
  });

  return { zones };
};

// POST /api/zones - Create a new zone
export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;

  if (request.method === "POST") {
    const data = await request.json();
    
    const zone = await db.deliveryZone.create({
      data: {
        shop,
        name: data.name,
        description: data.description,
        boundaries: JSON.stringify(data.boundaries),
        color: data.color || "#00FF00",
      },
      include: { rates: true },
    });

    return { zone, success: true };
  }

  if (request.method === "PUT") {
    const data = await request.json();
    
    const zone = await db.deliveryZone.update({
      where: { id: data.id, shop },
      data: {
        name: data.name,
        description: data.description,
        boundaries: data.boundaries ? JSON.stringify(data.boundaries) : undefined,
        color: data.color,
        isActive: data.isActive,
      },
      include: { rates: true },
    });

    return { zone, success: true };
  }

  if (request.method === "DELETE") {
    const data = await request.json();
    
    await db.deliveryZone.deleteMany({
      where: { id: data.id, shop },
    });

    return { success: true };
  }

  return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: { "Content-Type": "application/json" } });
};
