import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildTripCoverUrl,
  isGoogleStaticMapUrl,
  isUnoptimizedTripImage,
} from "./trip-image";

test("identifies legacy Google Static Maps URLs", () => {
  assert.equal(
    isGoogleStaticMapUrl(
      "https://maps.googleapis.com/maps/api/staticmap?center=1,2",
    ),
    true,
  );
  assert.equal(
    isGoogleStaticMapUrl("https://images.example.com/cover.jpg"),
    false,
  );
});

test("skips Next Image optimisation for map covers", () => {
  assert.equal(
    isUnoptimizedTripImage(
      "https://maps.googleapis.com/maps/api/staticmap?center=1,2",
    ),
    true,
  );
  assert.equal(
    isUnoptimizedTripImage("http://localhost:4000/api/trip-cover?latitude=1"),
    true,
  );
  assert.equal(
    isUnoptimizedTripImage("https://upload.wikimedia.org/photo.jpg"),
    false,
  );
});

test("builds a server-proxied map cover URL", () => {
  const url = buildTripCoverUrl(3.15, 101.7);
  assert.match(url, /\/api\/trip-cover\?/);
  assert.match(url, /latitude=3\.15/);
  assert.match(url, /longitude=101\.7/);
});
