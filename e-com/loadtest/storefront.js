/**
 * k6 load test — mixed read-heavy storefront profile.
 *
 * Install k6: https://k6.io/docs/get-started/installation/
 * Run:        k6 run loadtest/storefront.js
 * Against a deployed target: BASE_URL=https://skinstore.example.com k6 run loadtest/storefront.js
 *
 * Hits the hot paths a real visitor/crawler mix would: home, a collection
 * page, a product page, the products/search APIs, and a cart-validate call.
 * Weighted so browsing (home/collection/product) dominates over the two
 * heavier DB-query endpoints (search, cart), matching real traffic shape.
 */
import http from "k6/http";
import { check, sleep } from "k6";
import { Rate, Trend } from "k6/metrics";

export const errorRate = new Rate("errors");
export const productPageDuration = new Trend("product_page_duration");
export const searchDuration = new Trend("search_duration");

const BASE_URL = __ENV.BASE_URL || "http://localhost:3000";
// Fill these in with real seeded slugs before running against a live env —
// see PROGRESS.md "Load testing" for how these were chosen from the seed data.
const COLLECTION_SLUG = __ENV.COLLECTION_SLUG || "k-beauty";
const PRODUCT_SLUG = __ENV.PRODUCT_SLUG || "gentle-hydrating-cleanser";
const SEARCH_TERM = __ENV.SEARCH_TERM || "serum";

export const options = {
  scenarios: {
    ramping: {
      executor: "ramping-vus",
      startVUs: 0,
      stages: [
        { duration: "30s", target: 20 }, // warm up
        { duration: "1m", target: 50 }, // ramp to typical peak
        { duration: "2m", target: 100 }, // hold at 2x peak — find the ceiling
        { duration: "30s", target: 0 }, // cool down
      ],
    },
  },
  thresholds: {
    http_req_duration: ["p(95)<800", "p(99)<1500"],
    errors: ["rate<0.01"],
  },
};

function get(path, tags) {
  const res = http.get(`${BASE_URL}${path}`, { tags });
  const ok = check(res, {
    "status is 200": (r) => r.status === 200,
  });
  errorRate.add(!ok);
  return res;
}

export default function () {
  // Home (SSR + ISR, Redis-cached collection/banner reads)
  get("/", { name: "home" });
  sleep(0.5);

  // Collection page (product grid, paginated)
  get(`/collections/${COLLECTION_SLUG}`, { name: "collection" });
  sleep(0.5);

  // Product detail page (gallery + variants + related)
  const t0 = Date.now();
  get(`/products/${PRODUCT_SLUG}`, { name: "product_page" });
  productPageDuration.add(Date.now() - t0);
  sleep(0.5);

  // Public product-listing API (what the collection/search UI calls client-side)
  get(`/api/products?page=1`, { name: "api_products" });

  // Search (Postgres full-text — the endpoint most likely to be the first
  // bottleneck under load, see PROGRESS.md)
  const t1 = Date.now();
  get(`/api/search?q=${encodeURIComponent(SEARCH_TERM)}`, { name: "api_search" });
  searchDuration.add(Date.now() - t1);
  sleep(0.3);

  // Cart validate — the one write-shaped path in this mix (recomputes
  // prices server-side); low weight since it's the least frequent in a
  // browse-heavy session.
  if (Math.random() < 0.2) {
    const payload = JSON.stringify({ items: [{ productId: __ENV.PRODUCT_ID || "seed-product-1", qty: 1 }] });
    const res = http.post(`${BASE_URL}/api/cart`, payload, {
      headers: { "Content-Type": "application/json" },
      tags: { name: "api_cart_validate" },
    });
    errorRate.add(res.status >= 400 && res.status !== 422);
  }

  sleep(1);
}
