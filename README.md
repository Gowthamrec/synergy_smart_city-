# Synergy Smart City — App

A full smart-city operations app with a Citizen and Administrator login, a location (subdivision/zone) picker, and 8 modules — Traffic, Street Lighting, Waste, Water, Energy, Air Quality, Security, and Parking — each with its own live 3D digital twin (built with three.js).

## Features

- **Login** — choose Citizen or Administrator
- **Location picker** — 6 city zones/subdivisions, each with live stats
- **8 modules, each with a unique 3D digital twin**
- **Administrator**: live stats, log maintenance tickets, generate/download reports
- **Citizen**: report issues per module, track report status, view city update announcements
- **Alerts** — auto-generated from any module in Warning/Critical status

## Getting Started

Requires [Node.js](https://nodejs.org/) 18+.

```bash
npm install
npm run dev
```

Then open the printed local URL (typically `http://localhost:5173`) in your browser. For the best experience, open your browser's device toolbar and switch to a mobile viewport — the UI is designed mobile-first.

## Build for Production

```bash
npm run build
npm run preview
```

The production build is output to `dist/`, ready to deploy to any static host (Vercel, Netlify, GitHub Pages, etc.).

## Project Structure

```
synergy-smart-city-app/
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
└── src/
    ├── main.jsx      # React entry point
    ├── App.jsx       # Entire application (screens, 3D twins, mock data)
    └── index.css     # Tailwind entry
```

## Notes

- All data (zones, module stats, reports, maintenance tickets) is mock data generated client-side for demo purposes — nothing is persisted to a backend.
- 3D digital twins are built with plain [three.js](https://threejs.org/) (no external 3D models required).
- Icons via [lucide-react](https://lucide.dev/).
