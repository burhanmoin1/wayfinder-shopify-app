import { useLoaderData, useSubmit, Form } from "react-router";
import type { LoaderFunctionArgs, ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import db from "../db.server";
import {
  Page,
  Layout,
  Card,
  Button,
  Text,
  List,
  EmptyState,
  Badge,
  Modal,
  TextField,
  FormLayout,
} from "@shopify/polaris";
import { useState } from "react";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;

  const zones = await db.deliveryZone.findMany({
    where: { shop },
    include: { rates: true },
    orderBy: { createdAt: "desc" },
  });

  return { zones, shop };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;
  const formData = await request.formData();
  
  const intent = formData.get("intent");
  
  if (intent === "create") {
    const name = formData.get("name") as string;
    const description = formData.get("description") as string;
    const color = formData.get("color") as string;
    
    // For now, create a simple square zone around a default location
    // In the real app, this would come from a map drawing tool
    const defaultZone = {
      type: "Polygon",
      coordinates: [[
        [-74.0, 40.7],  // Example: NYC area
        [-73.9, 40.7],
        [-73.9, 40.8],
        [-74.0, 40.8],
        [-74.0, 40.7],
      ]],
    };
    
    await db.deliveryZone.create({
      data: {
        shop,
        name,
        description,
        boundaries: JSON.stringify(defaultZone),
        color: color || "#00FF00",
      },
    });
  }
  
  if (intent === "delete") {
    const id = formData.get("id") as string;
    await db.deliveryZone.deleteMany({
      where: { id, shop },
    });
  }
  
  return null;
};

export default function ZonesPage() {
  const { zones } = useLoaderData<typeof loader>();
  const submit = useSubmit();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newZone, setNewZone] = useState({ name: "", description: "", color: "#00FF00" });

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this zone?")) {
      submit({ intent: "delete", id }, { method: "POST" });
    }
  };

  const handleCreate = () => {
    submit(
      { 
        intent: "create", 
        name: newZone.name, 
        description: newZone.description,
        color: newZone.color,
      }, 
      { method: "POST" }
    );
    setIsModalOpen(false);
    setNewZone({ name: "", description: "", color: "#00FF00" });
  };

  return (
    <Page
      title="Delivery Zones"
      primaryAction={
        <Button variant="primary" onClick={() => setIsModalOpen(true)}>
          Add Zone
        </Button>
      }
    >
      <Layout>
        <Layout.Section>
          {zones.length === 0 ? (
            <EmptyState
              heading="No delivery zones yet"
              action={{
                content: "Add Zone",
                onAction: () => setIsModalOpen(true),
              }}
            >
              <p>Create delivery zones to set location-based shipping rates.</p>
            </EmptyState>
          ) : (
            <Card>
              <List>
                {zones.map((zone) => (
                  <List.Item key={zone.id}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <Text variant="bodyMd" fontWeight="bold">
                          {zone.name}
                        </Text>
                        <Text variant="bodySm" color="subdued">
                          {zone.description || "No description"}
                        </Text>
                        <div style={{ marginTop: "8px" }}>
                          <Badge tone={zone.isActive ? "success" : "critical"}>
                            {zone.isActive ? "Active" : "Inactive"}
                          </Badge>
                          <Badge tone="info" style={{ marginLeft: "8px" }}>
                            {zone.rates.length} rates
                          </Badge>
                        </div>
                      </div>
                      <Button destructive onClick={() => handleDelete(zone.id)}>
                        Delete
                      </Button>
                    </div>
                  </List.Item>
                ))}
              </List>
            </Card>
          )}
        </Layout.Section>
      </Layout>

      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add Delivery Zone"
        primaryAction={{
          content: "Create",
          onAction: handleCreate,
        }}
        secondaryActions={[
          {
            content: "Cancel",
            onAction: () => setIsModalOpen(false),
          },
        ]}
      >
        <Modal.Section>
          <FormLayout>
            <TextField
              label="Zone Name"
              value={newZone.name}
              onChange={(value: string) => setNewZone({ ...newZone, name: value })}
              autoComplete="off"
              helpText="e.g., Downtown, North Zone"
            />
            <TextField
              label="Description"
              value={newZone.description}
              onChange={(value: string) => setNewZone({ ...newZone, description: value })}
              autoComplete="off"
              multiline={3}
            />
            <TextField
              label="Zone Color"
              value={newZone.color}
              onChange={(value: string) => setNewZone({ ...newZone, color: value })}
              autoComplete="off"
              helpText="Hex color code for map display"
            />
            <Text tone="subdued" variant="bodySm">
              Note: Zone boundaries will be configured on the map after creation.
            </Text>
          </FormLayout>
        </Modal.Section>
      </Modal>
    </Page>
  );
}
