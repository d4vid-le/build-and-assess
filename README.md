# Build & Assess — Unit 1

A scroll-driven construction story and lead-capture page for **Build & Assess**:
watch a full apartment assemble phase by phase, walk through the kitchen and
living room at eye level, then land on an inspection pass — and a form.

**The pipeline:** Sketchfab model → Blender cleanup (1.6M → 323k tris) →
7-phase assembly rig + curated camera → animated GLB → Next.js scroll experience.

## Stack

- **Next.js 16** (App Router) · **TypeScript** · **vanilla CSS** (CSS Modules)
- **three.js** — GLB loading, meshopt, animation-mixer scroll scrubbing
- **Blender 5.3** — source of truth: cleanup, phasing, animation, camera, renders
- Static export (`output: "export"`) → **GitHub Pages**

## Develop

```bash
npm install
npm run dev        # http://localhost:3000
```

## Build & deploy

```bash
npm run build      # static export → ./out
```

**Deploy target: Netlify** (root-served, so Next's absolute `/_next` asset
paths work out of the box — GitHub Pages' `/build-and-assess/` subpath does
not, which is why that route was dropped).

- **From the repo (recommended):** [app.netlify.com](https://app.netlify.com)
  → *Add new site → Import an existing project* → pick
  `d4vid-le/build-and-assess`. `netlify.toml` supplies everything (build
  command `npm run build`, publish dir `out`, Node 22) — pushes to `main`
  auto-deploy.
- **One-off from this machine:**
  ```bash
  npx netlify-cli login
  npx netlify-cli deploy --dir=out --prod
  ```

GitHub Actions (`CI` workflow) still builds on every push as a CI check.
The legacy `gh-pages` branch / GitHub Pages site can be deleted from repo
settings — its assets 404 by design (subpath mismatch).

### Lead capture endpoint

The form POSTs JSON to `NEXT_PUBLIC_LEAD_ENDPOINT` (e.g.
[Formspree](https://formspree.io), [Web3Forms](https://web3forms.com), or your
own API). Set it as a repository **variable** (`Settings → Secrets and
variables → Actions → Variables`) named `LEAD_ENDPOINT` — CI injects it at
build time. Without it, the form falls back to a pre-filled `mailto:` draft;
replace `LEAD_EMAIL` in `components/LeadForm.tsx` with the real inbox.

## Debug hooks

The page exposes `window.__ba` for deterministic testing:

```js
__ba.set(0.565);   // jump to any scroll progress (0..1)
__ba.pos();        // camera world position
__ba.dur();        // animation clip duration (s)
```

## Project layout

```
app/                  Next.js app router (layout, page, global styles)
components/           Experience (scene + HUD + pins), LeadForm
lib/scene.ts          three.js engine: renderer, GLB, mixer, camera, projection
public/build-and-assess.glb   animated model (39 MB, WebP textures + meshopt)
build-and-assess.blend        Blender source: 7-phase rig + camera + lights
.github/workflows/    Pages deploy
web/                  legacy single-file prototype (not deployed)
```

## Model attribution

“Unit 1 – Apartment” by **baldoVReal**, [CC BY 4.0 via Sketchfab](https://sketchfab.com/3d-models/unit-1-apartment-7b1bda4da5f84315bad62605b4b26b90).
