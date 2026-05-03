import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import db from "../db.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, topic } = await authenticate.webhook(request);

  console.log(`Received ${topic} webhook for ${shop}`);

  const payload = await request.json();
  const orderId = payload.id;
  const cartToken = payload.cart_token;

  // Find any customer location captured for this cart/order
  const location = await db.customerLocation.findFirst({
    where: {
      shop,
      OR: [
        { cartToken },
        { orderId },
      ],
    },
  });

  if (location) {
    // Update the location with the order ID
    await db.customerLocation.update({
      where: { id: location.id },
      data: { orderId: orderId.toString() },
    });

    // Also save to order metafields via Shopify Admin API
    // This makes the coordinates visible in the Shopify admin
    // We'll need to add this functionality
    console.log(`Linked location ${location.id} to order ${orderId}`);
  }

  return new Response();
};
