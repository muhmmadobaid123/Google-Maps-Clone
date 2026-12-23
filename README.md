# Google Maps Clone

A full-featured, responsive **Google Maps Clone** built with **React 19 (JavaScript)**, **Vite**, **Leaflet / React Leaflet**, **React Router DOM**, and open geospatial APIs (**OpenStreetMap**, **Nominatim**, **Overpass API**, **OSRM**, and **Wikimedia REST**).

Designed to closely replicate Google Maps' interface, layout hierarchy, elevation, typography, and interactive workflows across desktop, tablet, and mobile viewports—without any TypeScript or fabricated business data.

---

## Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [API Integrations & Resilience](#api-integrations--resilience)
- [Project Structure](#project-structure)
- [Component & Architecture Overview](#component--architecture-overview)
- [Routes & Shareable Links](#routes--shareable-links)
- [Getting Started](#getting-started)
- [Local Storage Persistence](#local-storage-persistence)
- [Browser Capabilities & Permissions](#browser-capabilities--permissions)

---

## Features

### 1. Interactive Map & Multi-Layer System
- **Full-Viewport Map**: Smooth dragging, panning, mouse wheel zoom, zoom in/out controls, compass view reset, metric/imperial scale bar, and live cursor coordinates + zoom readout.
- **4 Switchable Map Layers** via the floating bottom-left `LayerSelector`:
  - **Default**: Standard OpenStreetMap street and landmark tiles.
  - **Satellite**: High-resolution Esri World Imagery with a toggleable **Labels** overlay (CartoDB labels).
  - **Terrain**: OpenTopoMap topographic elevation and contour tiles.
  - **Street**: CartoDB Voyager detailed street and transit grid.
- **Click-to-Drop Pin**: Click anywhere on the map to drop a pin and automatically reverse-geocode its address and coordinates.
- **Full-Screen Mode**: Native browser full-screen toggle from floating map controls.

### 2. Smart Search, Autocomplete & Voice Search
- **Debounced Autocomplete**: Live suggestions via Nominatim biased to the current map viewport (`viewbox`), supporting cities, countries, streets, addresses, landmarks, and direct coordinate queries (e.g., `48.8584, 2.2945`).
- **Keyboard Navigation**: `ArrowUp`, `ArrowDown`, `Enter`, and `Escape` support inside `SearchSuggestions`.
- **Voice Search UI**: Integrates the Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) with an interactive listening modal and clickable quick-query chips when microphone access or browser support is unavailable.
- **Search & Visit History**: Automatically stores recent searches and recently inspected locations with relative timestamps, individual item removal, and clear-all actions.

### 3. Nearby Places Discovery & Filters
- One-click floating category chips in the top bar:
  - **Restaurants**
  - **Hotels**
  - **Hospitals**
  - **ATMs**
  - **Petrol Pumps**
  - **Shopping Malls**
  - **Education**
- **Interactive Filtering**: Switch search radius (`1.5 km`, `3.5 km`, `7 km`) and filter places that include verified contact metadata (`Has contact info`: phone or website).
- Custom color-coded pins with clickable popups showing category, distance, address, coordinates, and quick **Details** / **Directions** actions.

### 4. Directions & Turn-by-Turn Navigation
- **Three Travel Modes**: **Driving**, **Walking**, and **Cycling** powered by dedicated OSRM profile servers.
- **Flexible Origin & Destination Selection**:
  - Autocomplete address/place search
  - **Your location** (Browser Geolocation API)
  - **Choose on map** (click directly on the map to set Origin `A` or Destination `B`)
  - Quick selection from **Saved places**
  - One-click **Swap** button to reverse origin and destination
- **Multiple Alternative Routes**: Displays alternative routes on the map (interactive polylines—click an alternative grey route to switch) and in `RouteSelector` with distance, travel time, road summary, and `"Fastest route"` badge.
- **Step-by-Step Instructions**: Turn-by-turn maneuver list with directional icons; clicking any step pans/zooms the map to that exact maneuver node with a permanent tooltip.

### 5. Place Details, Sharing & Real Metadata
- **Honest OSM Data**: Displays place name, category badge, full formatted address, decimal & DMS coordinates, and—when present in OpenStreetMap/Wikipedia tags—real thumbnails (via Wikimedia/Wikipedia REST API), opening hours, phone (`tel:`), website links, cuisine, wheelchair accessibility, and OSM stars/rating without fabricating missing fields.
- **Quick Actions**: **Directions**, **Save/Saved**, **Nearby**, **Share**, **Copy Coordinates**, and **Set as starting point**.
- **Share Modal**: Copyable shareable deep link (`/?lat=...&lng=...&name=...`), decimal coordinates, DMS coordinates, and native `navigator.share` support where available.

### 6. Distance Measurement Tool
- Toggleable **Measure distance** mode from the floating map controls, layer tray, or left rail.
- Click multiple points on the map to trace a straight-line path with dashed polylines, cumulative distance tooltips on every vertex, and a live `MeasureToolBanner` showing total distance in metric (`m` / `km`) and miles (`mi`), plus **Undo** and **Clear** controls.

### 7. Responsive Layout
- **Desktop**: Slim left icon rail (`72px`), collapsible white sidebar (`408px`) with collapse/expand side tab, floating rounded top search bar, horizontal category chips, bottom-left layer selector, and bottom-right map controls.
- **Tablet & Mobile**: Adapts into a full-width top search bar, horizontally scrollable category bar, slide-out hamburger navigation drawer, and expandable/collapsible bottom sheet for results, place details, directions, saved places, and recents.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| **UI Framework** | React (`^19.3.1`, JavaScript ES6+) |
| **Build Tool** | Vite (`^8.4.5`) & `@vitejs/plugin-react` (`^6.4.0`) |
| **Routing** | React Router DOM (`^7.18.8`) |
| **Mapping Engine** | Leaflet (`^1.9.4`) & React Leaflet (`^5.0.0`) |
| **Icons** | Lucide React (`^1.96.0`) |
| **Styling** | Modular CSS3 with CSS Custom Properties (separate `.css` per component) |
| **APIs** | OpenStreetMap Tiles, Esri World Imagery, OpenTopoMap, CartoDB, Nominatim, Photon (fallback), Overpass API, OSRM, Wikimedia REST |
| **Browser APIs** | Geolocation API, Local Storage, Web Speech API, Fullscreen API, Clipboard API, Web Share API |

---

## API Integrations & Resilience

All network calls live in dedicated modules inside `src/services/` and share request handling in [`apiClient.js`](src/services/apiClient.js):

- **Request Timeouts & Cancellation**: Every `fetchJson` call supports `AbortController` timeouts and external `AbortSignal` cleanup when typing or switching panels.
- **In-Memory TTL Caching**: Reduces duplicate public API requests across searches, reverse geocoding, nearby POI queries, route calculations, and Wikipedia thumbnails.
- **Nominatim Rate Limiting & Fallback** ([`nominatimService.js`](src/services/nominatimService.js)):
  - Queues requests through a `1050ms` sequential rate limiter to respect Nominatim's 1 request/second usage policy.
  - Falls back to OpenStreetMap-based [Photon](https://photon.komoot.io) if Nominatim returns an error or rate limit.
- **Overpass Mirror & Fallback** ([`overpassService.js`](src/services/overpassService.js)):
  - Queries `overpass-api.de`, automatically retries via `overpass.kumi.systems` on failure, and falls back to bounded Nominatim search if mirrors are busy.
- **OSRM Multi-Profile Routing** ([`osrmService.js`](src/services/osrmService.js)):
  - Uses dedicated profile endpoints on `routing.openstreetmap.de` (`routed-car`, `routed-foot`, `routed-bike`) for accurate driving, walking, and cycling speeds/durations, with automatic fallback to `router.project-osrm.org`.

---

## Project Structure

```text
├── index.html
├── package.json
├── vite.config.js
├── public/
│   └── favicon.svg
└── src/
    ├── App.jsx
    ├── main.jsx
    ├── assets/
    │   └── categoryIcons.js
    ├── components/
    │   ├── DirectionsPanel.css
    │   ├── DirectionsPanel.jsx
    │   ├── Header.css
    │   ├── Header.jsx
    │   ├── LayerSelector.css
    │   ├── LayerSelector.jsx
    │   ├── LocationMarker.css
    │   ├── LocationMarker.jsx
    │   ├── MapControls.css
    │   ├── MapControls.jsx
    │   ├── MapView.css
    │   ├── MapView.jsx
    │   ├── MeasureToolBanner.css
    │   ├── MeasureToolBanner.jsx
    │   ├── NearbyCategoriesBar.css
    │   ├── NearbyCategoriesBar.jsx
    │   ├── PlaceDetails.css
    │   ├── PlaceDetails.jsx
    │   ├── RecentSearches.css
    │   ├── RecentSearches.jsx
    │   ├── RouteSelector.css
    │   ├── RouteSelector.jsx
    │   ├── SavedPlaces.css
    │   ├── SavedPlaces.jsx
    │   ├── SearchBar.css
    │   ├── SearchBar.jsx
    │   ├── SearchResultsPanel.css
    │   ├── SearchResultsPanel.jsx
    │   ├── SearchSuggestions.css
    │   ├── SearchSuggestions.jsx
    │   ├── ShareModal.css
    │   ├── ShareModal.jsx
    │   ├── Sidebar.css
    │   ├── Sidebar.jsx
    │   ├── Toast.css
    │   └── Toast.jsx
    ├── context/
    │   └── MapContext.jsx
    ├── hooks/
    │   ├── useDebounce.js
    │   ├── useGeolocation.js
    │   ├── useLocalStorage.js
    │   ├── useMediaQuery.js
    │   └── useVoiceSearch.js
    ├── layouts/
    │   ├── MainLayout.css
    │   └── MainLayout.jsx
    ├── pages/
    │   ├── MapPage.css
    │   └── MapPage.jsx
    ├── services/
    │   ├── apiClient.js
    │   ├── nominatimService.js
    │   ├── osrmService.js
    │   ├── overpassService.js
    │   ├── tileLayers.js
    │   └── wikimediaService.js
    ├── styles/
    │   ├── global.css
    │   ├── leaflet-overrides.css
    │   └── variables.css
    └── utils/
        ├── formatters.js
        ├── geoUtils.js
        └── storage.js
```

---

## Component & Architecture Overview

- **`MapContext` (`src/context/MapContext.jsx`)**: Centralizes application state—map center/zoom, fly-to triggers, active tile layer, satellite label toggle, geolocation, search & nearby results, selected place, OSRM routes & active step, distance measurement points, saved places, recent searches/locations, and toast/share modals—without unmounting the Leaflet `<MapContainer>` across route changes.
- **`MapView` (`src/components/MapView.jsx`)**: Renders the Leaflet map, base & overlay tile layers, search/nearby/selected markers, primary & alternative route polylines, step highlights, distance measurement path, scale control, and a localized cursor-coordinate tracker (`mousemove` stays local to `MapView` to avoid tree-wide re-renders).
- **`MainLayout` (`src/layouts/MainLayout.jsx`)**: Composes the full-screen map stage with floating `Header`, `Sidebar`, `LayerSelector`, `MapControls`, `MeasureToolBanner`, `ShareModal`, and `Toast`.

---

## Routes & Shareable Links

React Router keeps the map mounted while syncing sidebar panels with URL routes:

| Route / Query | Behavior |
| --- | --- |
| `/` | Default interactive map view |
| `/directions` | Opens the Directions & Turn-by-Turn Navigation panel |
| `/saved` | Opens the Saved Places panel |
| `/recents` | Opens the Recent Searches & Locations panel |
| `/?lat=<lat>&lng=<lng>&name=<label>` | Deep-links to coordinates, centers the map, reverse-geocodes the location, and opens `PlaceDetails` |

---

## Getting Started

### Prerequisites
- **Node.js** `v18+` (tested with Node `v24.22.0` and npm `11.19.1`)
- An active internet connection for map tiles, geocoding, nearby POIs, and routing APIs

### Installation

```bash
npm install
```

### Run Development Server

```bash
npm run dev
```

Open the local URL printed by Vite (default: `http://localhost:5173/`).

### Build for Production

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

---

## Local Storage Persistence

The application saves user state locally in `window.localStorage` under the following keys (defined in `src/utils/storage.js`):

- `gmaps_clone_saved_places_v1` — Bookmarked places
- `gmaps_clone_recent_searches_v1` — Up to 15 recent search queries
- `gmaps_clone_recent_locations_v1` — Up to 15 recently visited places/pins
- `gmaps_clone_map_prefs_v1` — Last map center, zoom level, active layer (`default` / `satellite` / `terrain` / `street`), and satellite label toggle

---

## Browser Capabilities & Permissions

- **Geolocation**: Clicking **Show your location** (bottom-right crosshair) or **Your location** in Directions requests browser location permission (`navigator.geolocation.getCurrentPosition`). Requires HTTPS or `localhost`.
- **Voice Search**: Uses `SpeechRecognition` / `webkitSpeechRecognition` (supported in Chromium-based browsers and Safari). When unsupported or blocked, the Voice Search modal provides quick sample queries.
- **Clipboard & Sharing**: Uses `navigator.clipboard.writeText` for copying links/coordinates and `navigator.share` where supported.
