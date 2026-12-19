# Future idea: gallery paintings in the labyrinth

Not implemented. Idea: roughly 1 in 7 wall posters could be a real painting from the
dovsky gallery instead of a generated Rorschach blot.

## MVP subtopics

- **Bucket access (private gallery):** Keep the gallery bucket private. Create a service
  account in the babelon Firebase project and grant it Storage Object Viewer on the
  gallery bucket via cross-project bucket IAM/permissions.
- **Manifest:** A tiny script or Cloud Function lists painting object paths + titles into
  one JSON (or Firestore doc); babelon fetches it once.
- **Serving images:** Mint short-lived signed URLs server-side (Cloud Function) or proxy
  through it, so the gallery stays private and CORS is handled.
- **Simpler alternative:** If exposing is acceptable, public-read the paintings folder +
  CORS on the bucket; no server needed.
- **Selection:** Deterministic hash of cell/painting id → 1 in 7 posters becomes a gallery
  painting; stable for that wall.
- **Rendering:** Reuse the wall plane, load the image as a Three.js texture, keep the dark
  frame; show the parchment rectangle until it loads.
- **Fallbacks & limits:** Missing/failed image keeps the rectangle; small texture cache with
  eviction and a cap on concurrent loads.
- **Prerequisite:** Babelon must first be deployed on Firebase (currently static GitHub
  Pages) for server-side signed URLs to make sense.
