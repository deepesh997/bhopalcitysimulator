# Bhopal City Simulator — Web Edition (Vercel & Render Ready)

A browser-playable **Three.js / WebGL** build of **Slice 01 (Upper Lake & VIP Road)** with zero build step required.

## Run Locally

```powershell
cd web
python -m http.server 4173
```

Open <http://localhost:4173> in your browser.

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import it in **Vercel** (<https://vercel.com/new>).
3. Set **Root Directory** to `web`.
4. Leave Build Command empty (Framework Preset: **Other**).
5. Click **Deploy**.

## Deploy to Render

1. Push this repository to GitHub.
2. In **Render** (<https://dashboard.render.com/>), choose **New → Static Site**.
3. Set **Root Directory** to `web` and **Publish Directory** to `.`.
4. Leave Build Command empty and click **Create Static Site**.

> **Map attribution:** OpenStreetMap data © OpenStreetMap contributors (ODbL 1.0).
