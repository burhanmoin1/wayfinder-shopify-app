import type { LoaderFunctionArgs } from "react-router";
import { redirect, Form, useLoaderData } from "react-router";

import { login } from "../../shopify.server";

import styles from "./styles.module.css";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);

  if (url.searchParams.get("shop")) {
    throw redirect(`/app?${url.searchParams.toString()}`);
  }

  return { showForm: Boolean(login) };
};

export default function App() {
  const { showForm } = useLoaderData<typeof loader>();

  return (
    <div className={styles.index}>
      <div className={styles.index}>
        <div className={styles.content}>
          <h1>Wayfinder - Local Delivery GPS</h1>
          <p>Collect precise customer delivery locations and create custom shipping zones for local delivery businesses.</p>
          {showForm && (
            <Form className={styles.form} method="post" action="/auth/login">
              <label className={styles.label}>
                <span>Shop domain</span>
                <input
                  className={styles.input}
                  type="text"
                  name="shop"
                  placeholder="e.g: my-shop-domain.myshopify.com"
                  required
                />
                <button className={styles.button} type="submit">Log in</button>
              </label>
            </Form>
          )}
          <ul className={styles.list}>
            <li>
              <strong>GPS Location Capture.</strong> Customers pinpoint exact delivery locations on a map.
            </li>
            <li>
              <strong>Delivery Zones.</strong> Draw custom zones and set shipping rates per zone.
            </li>
            <li>
              <strong>Auto Rate Calculation.</strong> Shipping rates calculated based on customer location.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
