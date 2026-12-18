<div align="center">

  # 🌤️ SkyPulse Studio

  **A next-generation, liquid-glass live weather dashboard with animated SVG icons, real-time precipitation radar playback, synthesized ambient weather soundscapes, voice search & briefings, and smart travel/outfit recommendations.**

  <p>
    <a href="https://116snehaverma.github.io/weather-App/">
      <img src="https://img.shields.io/badge/LIVE_DEMO-Open_SkyPulse_Studio-38bdf8?style=for-the-badge&logo=githubpages&logoColor=white" alt="Live Demo" />
    </a>
    <a href="https://github.com/116SnehaVerma/weather-App">
      <img src="https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub Repo" />
    </a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white" alt="HTML5" />
    <img src="https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white" alt="CSS3" />
    <img src="https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=flat-square&logo=javascript&logoColor=black" alt="JavaScript" />
    <img src="https://img.shields.io/badge/Leaflet-199900?style=flat-square&logo=leaflet&logoColor=white" alt="Leaflet" />
    <img src="https://img.shields.io/badge/Web_Audio_API-Synthesized-8b5cf6?style=flat-square" alt="Web Audio API" />
    <img src="https://img.shields.io/badge/Web_Speech_API-Voice-ec4899?style=flat-square" alt="Web Speech API" />
    <img src="https://img.shields.io/badge/Zero_Build_Step-Vanilla_JS-34d399?style=flat-square" alt="Zero Build Step" />
  </p>

</div>

---

## 📸 Preview

### Desktop Dashboard (Hero & Interactive 24-Hour Overview)
![SkyPulse Studio Desktop Hero](screenshots/desktop-hero.png)

### Complete Full-Page Dashboard (Radar Studio · 7-Day Forecast · Outfit AI · Insights)
![SkyPulse Studio Full Dashboard](screenshots/desktop-full.png)

### Responsive Mobile View
<p align="center">
  <img src="screenshots/mobile-view.png" alt="SkyPulse Studio Mobile View" width="320" />
</p>

---

## ✨ Key Features

### 🎨 Visual Craft & UX
- **12 Living Atmospheric Themes** — Background gradients, lighting halos, and glass tints dynamically adapt to weather conditions & time of day (Clear Day, Partly Cloudy, Overcast, Rain, Storm, Snow, Mist, Night).
- **Liquid Glass Bento UI + Mouse Spotlight** — Subtle radial glow follows cursor movement across every card with crisp inner rim highlights and film-grain depth.
- **Custom Animated SVG Weather Icons** — Handcrafted scalable icons (`icons.js`) with CSS animations (spinning sun rays, drifting clouds, falling rain/snow, lightning flash, twinkling stars) — zero external image dependencies.
- **Ambient `<canvas>` Particle Engine** — Real-time raindrops, snowfall, lightning flashes, sunlit dust motes, mist layers, and twinkling night stars (toggleable from the top bar).
- **Dynamic Temperature Gradient & Count-Up Transitions** — Hero temperature smoothly animates and shifts color spectrum from icy blue to warm gold to coral.
- **Fully Responsive** — Designed desktop-first for wide monitors and scales cleanly down to laptops, tablets, and mobile phones.

### 🚀 Advanced Functional Modules
- **🎬 Live Radar Studio (Time-Lapse Playback)** — Interactive **Leaflet + Esri Dark Gray** map with **RainViewer** past & forecast precipitation radar tiles, infrared cloud satellite toggle, **Play/Pause timeline scrubber**, and **click-anywhere coordinate weather lookup**.
- **🎧 Synthesized Ambient Weather Soundscapes** — Built purely with the **Web Audio API** (zero MP3 files required!) — plays realistic rain patter, soft wind breeze, or calm night ambience matched to the live weather with a volume slider.
- **🎙️ Voice Search & Spoken Weather Briefing** — Search cities hands-free via the **Web Speech API** microphone button, or click the briefing button to hear a natural spoken anchor-style weather report.
- **📊 Interactive 24-Hour Smooth Area Chart** — Custom inline SVG Bezier chart with switchable metric tabs (**Temperature**, **Rain %**, **Wind**, **UV Index**), rainfall bars, dynamic viewBox resizing, and hover/touch tooltips.
- **⏱️ Golden Windows Finder** — Scans the next 24 hours to highlight the **Best Workout Hour**, **Next Rain Countdown**, and **Golden Hour Photography Window**.
- **📅 Expandable 7-Day Forecast** — Accurately positioned weekly temperature range bars; click any day to reveal condition details, rain total, max wind, humidity, peak UV, and sunrise.
- **👕 Smart Outfit & Essentials AI** — Auto-generates practical gear recommendations (*Jacket, Umbrella, Sunglasses, N95 Mask, Lip Balm, Sneakers*) and a live **Comfort Score (`/10`)**.
- **✈️ Trip Weather Route Planner** — Enter any origin and destination city to compare live weather side-by-side with temperature delta (`Δ`), AQI comparison, and a smart travel verdict.
- **📸 Shareable PNG Weather Snapshot Card** — One-click export draws a high-resolution `1080×600` poster card on `<canvas>` and downloads it instantly.
- **🌐 Bilingual `EN / HI` Toggle** — Switch UI headings, advisories, outfit tips, and voice briefings seamlessly between **English** and **Hinglish**.
- **⭐ Live Multi-City Ticker & Compare Modal** — Save favorites in `localStorage` with live temperature badges in the top bar and side-by-side comparison modal.
- **🔄 Dual-API Reliability** — Uses **WeatherAPI** as primary and automatically enriches/falls back to **Open-Meteo** (no API key required) for uninterrupted 7-day forecast, hourly, and Air Quality data.

---

## 🧠 Atmospheric Insights Telemetry
- **Air Quality Index (AQI)** — Animated semicircular gauge with `PM2.5`, `PM10`, `O₃`, `NO₂` pollutant breakdown & health guidance.
- **UV Index** — Color spectrum meter with SPF / sun exposure recommendations.
- **Wind & Rotating Compass** — Live SVG compass needle aligned to real wind direction + sustained speed, gusts, and Beaufort description.
- **Sun & Moon Cycle** — Animated quadratic Bezier daylight arc showing real-time sun progress, daylight duration, and moon phase illumination.
- **Humidity & Dew Point**, **Atmospheric Pressure**, **Visibility**, **Cloud Cover & Precipitation**, and **5 Lifestyle Readiness Scores** (*Running, Driving, Laundry, Travel, Stargazing*).

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
|---|---|
| `/` | Focus city search bar |
| `L` | Detect current location (GPS) |
| `U` | Toggle `°C` / `°F` units |
| `M` | Toggle ambient weather soundscape |
| `S` | Download PNG weather snapshot card |
| `R` | Refresh live weather data |
| `Esc` | Close dropdown / Compare modal |

---

## 🏗️ Project Architecture

```text
weather-App/
├── index.html          # Semantic dashboard layout & accessible markup
├── style.css           # 12 atmospheric themes, Liquid Glass, spotlights & responsive grids
├── icons.js            # Animated SVG weather icons, theme/effect & moon-phase resolvers
├── app.js              # Dual API service, Web Audio, Speech API, Leaflet radar & charts
├── screenshots/        # Live desktop & mobile captures for README showcase
└── README.md           # Project documentation
```

### APIs & Browser Capabilities Used
- [WeatherAPI](https://www.weatherapi.com/) — Current weather, hourly data, AQI, alerts & autocomplete
- [Open-Meteo](https://open-meteo.com/) — Free no-key fallback & full 7-day forecast enrichment + Air Quality API
- [RainViewer](https://www.rainviewer.com/) — Live animated past & nowcast precipitation radar tiles
- [Leaflet](https://leafletjs.com/) & **Esri World Dark Gray Canvas** — Interactive click-anywhere weather map
- **BigDataCloud** — Free reverse geocoding for GPS & map-click coordinates
- **Web Audio API**, **Web Speech API**, **HTML5 Canvas**, **Geolocation API**, **`localStorage`**

---

## 🚀 Run Locally

No build tools, bundlers, or `npm install` needed!

```bash
# Clone the repository
git clone https://github.com/116SnehaVerma/weather-App.git

# Navigate into the project
cd weather-App

# Open index.html directly in your browser or use VS Code Live Server
```

---

## 👩‍💻 Author

**Sneha Verma** — [GitHub @116SnehaVerma](https://github.com/116SnehaVerma)

<p align="center"><sub>If you found this project cool, consider dropping a ⭐ on the repo!</sub></p>
