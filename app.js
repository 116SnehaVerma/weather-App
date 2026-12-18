/**
 * ============================================================================
 *  SkyPulse Studio — Next-Gen Live Weather Dashboard (app.js)
 * ----------------------------------------------------------------------------
 *  Modules:
 *   1. State, Storage & i18n (EN / Hinglish)
 *   2. Dual Weather API (WeatherAPI + auto Open-Meteo fallback)
 *   3. Ambient Canvas Particle Engine (rain, snow, storm, stars, sun, mist)
 *   4. Web Audio Weather Soundscapes (100% browser-synthesized!)
 *   5. Voice Search & Live Anchor Briefing (Web Speech API)
 *   6. Animated Leaflet + RainViewer Radar Time-Lapse Scrubber
 *   7. Interactive 24h SVG Area Chart + Golden Windows Finder
 *   8. Outfit & Packing AI, Trip Route Planner, Live Ticker & PNG Card Export
 *   9. Spotlight Mouse Glow, Animated Temp Counter & Compare Modal
 * ============================================================================
 */

"use strict";

/* ---------------- Configuration ---------------- */
const CONFIG = {
  WEATHER_API_KEY: "e0e65d3fb76540c9b68152534251402",
  WEATHER_API_BASE: "https://api.weatherapi.com/v1",
  DEFAULT_CITY: "New Delhi",
  DEFAULT_FAVORITES: ["New Delhi", "Mumbai", "London", "Tokyo", "New York"],
  STORAGE_KEYS: {
    UNIT: "skypulse_unit",
    FAVS: "skypulse_favorites",
    LAST_CITY: "skypulse_last_city",
    EFFECTS: "skypulse_effects",
    LANG: "skypulse_lang",
  },
};

/* ---------------- Bilingual UI Dictionary (EN / Hinglish) ---------------- */
const I18N = {
  en: {
    humidity: "Humidity",
    wind: "Wind",
    rainChance: "Rain",
    overview24: "24-Hour Overview",
    hoverTip: "Hover or tap chart to inspect hourly conditions",
    forecast7: "7-Day Forecast",
    clickDay: "Click any day for detailed breakdown",
    liveRadar: "Live Radar Studio",
    mapClick: "Click anywhere on the map · Play radar timeline below",
    outfitTitle: "Smart Outfit & Essentials",
    outfitSub: "Auto-picked for current temp, rain, UV, wind & AQI",
    routeTitle: "Trip Weather Planner",
    routeSub: "Compare weather between any two cities before you travel",
    insightsTitle: "Atmospheric Insights",
    insightsSub: "Real-time environmental telemetry & comfort indices",
    lifeTitle: "Smart Lifestyle Score",
    lifeSub: "Calculated live from temperature, rain, UV, wind & AQI",
  },
  hi: {
    humidity: "Nami",
    wind: "Hawa",
    rainChance: "Baarish",
    overview24: "Agle 24 Ghante",
    hoverTip: "Har ghante ka haal dekhne ke liye chart pe hover karein",
    forecast7: "7 Din Ka Mausam",
    clickDay: "Poori jankari ke liye kisi bhi din pe click karein",
    liveRadar: "Live Radar Studio",
    mapClick: "Map pe kahin bhi click karein · Neeche radar play karein",
    outfitTitle: "Aaj Kya Pehnein (Smart Tips)",
    outfitSub: "Mausam, baarish, UV aur AQI ke hisab se best kapde & gear",
    routeTitle: "Trip Weather Planner",
    routeSub: "Ghoomne se pehle dono shehron ka mausam compare karein",
    insightsTitle: "Mausam Ke Deep Metrics",
    insightsSub: "Real-time hawa, AQI, UV, pressure aur roshni ka data",
    lifeTitle: "Smart Lifestyle Score",
    lifeSub: "Running, driving, laundry aur outing ke liye best score",
  },
};

/* ---------------- App State ---------------- */
const state = {
  data: null,
  unit: localStorage.getItem(CONFIG.STORAGE_KEYS.UNIT) || "C",
  lang: localStorage.getItem(CONFIG.STORAGE_KEYS.LANG) || "en",
  favorites: loadJSON(CONFIG.STORAGE_KEYS.FAVS, CONFIG.DEFAULT_FAVORITES),
  favTemps: {}, // live ticker cache: { "mumbai": { temp_c: 29, isDay: 1 } }
  effectsEnabled: localStorage.getItem(CONFIG.STORAGE_KEYS.EFFECTS) !== "false",
  chartMetric: "temp",
  mapLayer: "radar",
  useWeatherApi: true,
  clockTimer: null,
  searchTimer: null,
  searchResults: [],
  activeSuggestion: -1,
  lastQuery: localStorage.getItem(CONFIG.STORAGE_KEYS.LAST_CITY) || CONFIG.DEFAULT_CITY,
};

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

const $ = (id) => document.getElementById(id);

/* ---------------- Unit Helpers ---------------- */
const fmtTemp = (c) => (state.unit === "F" ? Math.round(c * 9 / 5 + 32) : Math.round(c));
const fmtTempUnit = () => (state.unit === "F" ? "°F" : "°C");
const fmtSpeed = (kph) =>
  state.unit === "F" ? `${Math.round(kph * 0.621371)} mph` : `${Math.round(kph)} km/h`;
const fmtDist = (km) =>
  state.unit === "F" ? `${(km * 0.621371).toFixed(1)} mi` : `${Number(km).toFixed(1)} km`;
const fmtPressure = (mb) =>
  state.unit === "F" ? `${(mb * 0.02953).toFixed(2)} inHg` : `${Math.round(mb)} hPa`;

/* ---------------- Toast Notifications ---------------- */
function showToast(message, type = "info", duration = 3200) {
  const container = $("toastContainer");
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(20px)";
    toast.style.transition = "all 0.25s ease";
    setTimeout(() => toast.remove(), 260);
  }, duration);
}

/* ---------------- Apply Language ---------------- */
function applyLanguage() {
  const dict = I18N[state.lang] || I18N.en;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    if (dict[key]) el.textContent = dict[key];
  });
  const btn = $("langBtn");
  btn.textContent = state.lang === "hi" ? "HI" : "EN";
  btn.classList.toggle("hi", state.lang === "hi");
  if (state.data) {
    renderHeroAdvice(state.data);
    renderOutfitAI(state.data);
    renderLifestyle(state.data);
    renderGoldenWindows(state.data);
  }
}

/* ---------------- Smooth Number Count-Up ---------------- */
function animateNumber(el, targetVal, duration = 450) {
  const start = parseFloat(el.textContent);
  if (isNaN(start)) { el.textContent = targetVal; return; }
  const startTime = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(start + (targetVal - start) * eased);
    if (p < 1) requestAnimationFrame(step);
    else el.textContent = targetVal;
  };
  requestAnimationFrame(step);
}

/* ============================================================================
   1. DUAL WEATHER API SERVICE (WeatherAPI + Auto Open-Meteo Fallback)
   ============================================================================ */
async function fetchWeather(query) {
  if (state.useWeatherApi && CONFIG.WEATHER_API_KEY) {
    try {
      const url = `${CONFIG.WEATHER_API_BASE}/forecast.json?key=${encodeURIComponent(
        CONFIG.WEATHER_API_KEY
      )}&q=${encodeURIComponent(query)}&days=7&aqi=yes&alerts=yes`;
      const res = await fetch(url);
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) state.useWeatherApi = false;
        throw new Error(`WeatherAPI HTTP ${res.status}`);
      }
      const raw = await res.json();
      const normalized = normalizeWeatherAPI(raw);
      // WeatherAPI free plan only returns 3 forecast days -> enrich with full 7-day forecast from Open-Meteo!
      if (normalized.daily.length < 7) {
        try {
          const omDays = await fetchOpenMeteoDaily(normalized.location.lat, normalized.location.lon);
          if (omDays.length >= 7) normalized.daily = omDays;
        } catch {}
      }
      return normalized;
    } catch (err) {
      console.warn("WeatherAPI unavailable, using Open-Meteo:", err.message);
    }
  }
  return fetchOpenMeteo(query);
}

async function fetchOpenMeteoDaily(lat, lon) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max` +
    `&hourly=relative_humidity_2m&timezone=auto&forecast_days=7`;
  const r = await fetch(url);
  if (!r.ok) return [];
  const w = await r.json();
  const d = w.daily, h = w.hourly;
  return d.time.map((dateStr, i) => ({
    date: dateStr,
    condition: WeatherIcons.wmoToText(d.weather_code[i]),
    min_c: d.temperature_2m_min[i],
    max_c: d.temperature_2m_max[i],
    rainChance: d.precipitation_probability_max?.[i] ?? 0,
    precip_mm: d.precipitation_sum?.[i] ?? 0,
    humidity: h?.relative_humidity_2m?.[Math.min(i * 24 + 12, (h.relative_humidity_2m.length || 1) - 1)] ?? 50,
    wind_kph: d.wind_speed_10m_max?.[i] ?? 0,
    uv: d.uv_index_max?.[i] ?? 0,
    sunrise: formatTime12(d.sunrise[i]),
    sunset: formatTime12(d.sunset[i]),
  }));
}

function normalizeWeatherAPI(raw) {
  const cur = raw.current;
  const loc = raw.location;
  const days = raw.forecast.forecastday;
  const today = days[0];
  const localEpoch = loc.localtime_epoch || Math.floor(Date.now() / 1000);
  const allHours = days.flatMap((d) => d.hour);
  const upcomingHours = allHours
    .filter((h) => h.time_epoch >= localEpoch - 3600)
    .slice(0, 24)
    .map((h) => ({
      time: h.time,
      hourLabel: h.time.slice(11, 16),
      temp_c: h.temp_c,
      feels_c: h.feelslike_c,
      condition: h.condition.text,
      isDay: h.is_day,
      rainChance: h.chance_of_rain ?? 0,
      precip_mm: h.precip_mm ?? 0,
      wind_kph: h.wind_kph,
      uv: h.uv ?? 0,
      humidity: h.humidity,
    }));

  const aq = cur.air_quality || {};
  const aqiNum = aq.pm2_5 != null ? pm25ToAqi(aq.pm2_5) : epaToAqi(aq["us-epa-index"] || 0);

  return {
    source: "WeatherAPI",
    location: {
      name: loc.name, region: loc.region || "", country: loc.country || "",
      lat: loc.lat, lon: loc.lon, tzId: loc.tz_id, localtime: loc.localtime,
    },
    current: {
      temp_c: cur.temp_c, feels_c: cur.feelslike_c, condition: cur.condition.text,
      isDay: cur.is_day, humidity: cur.humidity,
      dewpoint_c: cur.dewpoint_c ?? estimateDewPoint(cur.temp_c, cur.humidity),
      wind_kph: cur.wind_kph, gust_kph: cur.gust_kph ?? cur.wind_kph * 1.25,
      wind_deg: cur.wind_degree ?? 0, wind_dir: cur.wind_dir || degToDir(cur.wind_degree ?? 0),
      pressure_mb: cur.pressure_mb, vis_km: cur.vis_km, cloud: cur.cloud,
      uv: cur.uv ?? 0, precip_mm: today.day.totalprecip_mm ?? cur.precip_mm ?? 0,
      rainChance: today.day.daily_chance_of_rain ?? 0,
    },
    astro: {
      sunrise: today.astro.sunrise, sunset: today.astro.sunset,
      moonPhase: today.astro.moon_phase, moonIllum: today.astro.moon_illumination,
    },
    aqi: {
      value: aqiNum,
      pm25: aq.pm2_5 != null ? Number(aq.pm2_5).toFixed(1) : null,
      pm10: aq.pm10 != null ? Number(aq.pm10).toFixed(1) : null,
      o3: aq.o3 != null ? Number(aq.o3).toFixed(1) : null,
      no2: aq.no2 != null ? Number(aq.no2).toFixed(1) : null,
    },
    hourly: upcomingHours,
    daily: days.map((d) => ({
      date: d.date, condition: d.day.condition.text,
      min_c: d.day.mintemp_c, max_c: d.day.maxtemp_c,
      rainChance: d.day.daily_chance_of_rain ?? 0, precip_mm: d.day.totalprecip_mm ?? 0,
      humidity: d.day.avghumidity ?? 0, wind_kph: d.day.maxwind_kph ?? 0,
      uv: d.day.uv ?? 0, sunrise: d.astro.sunrise, sunset: d.astro.sunset,
    })),
    alerts: (raw.alerts?.alert || []).map((a) => ({
      title: a.headline || a.event || "Weather Alert", desc: (a.desc || "").slice(0, 180),
    })),
  };
}

async function fetchOpenMeteo(query) {
  let lat, lon, name, region, country;
  const coordMatch = String(query).trim().match(/^(-?\d+(\.\d+)?)\s*,\s*(-?\d+(\.\d+)?)$/);
  if (coordMatch) {
    lat = parseFloat(coordMatch[1]);
    lon = parseFloat(coordMatch[3]);
    const rev = await reverseGeocode(lat, lon);
    name = rev.name; region = rev.region; country = rev.country;
  } else {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`
    );
    if (!geoRes.ok) throw new Error("Geocoding failed");
    const geo = await geoRes.json();
    if (!geo.results?.length) throw new Error(`City "${query}" not found`);
    const g = geo.results[0];
    lat = g.latitude; lon = g.longitude; name = g.name; region = g.admin1 || ""; country = g.country || "";
  }

  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m` +
    `&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,uv_index,visibility,is_day` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max` +
    `&timezone=auto&forecast_days=7`;
  const aqUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}` +
    `&current=us_aqi,pm10,pm2_5,ozone,nitrogen_dioxide&timezone=auto`;

  const [wRes, aqRes] = await Promise.all([fetch(weatherUrl), fetch(aqUrl).catch(() => null)]);
  if (!wRes.ok) throw new Error("Forecast fetch failed");
  const w = await wRes.json();
  const aq = aqRes?.ok ? await aqRes.json() : null;

  const cur = w.current, h = w.hourly, d = w.daily;
  let startIdx = h.time.findIndex((t) => t.startsWith((cur.time || "").slice(0, 13)));
  if (startIdx < 0) startIdx = 0;

  const hourly = [];
  for (let i = startIdx; i < Math.min(startIdx + 24, h.time.length); i++) {
    hourly.push({
      time: h.time[i], hourLabel: h.time[i].slice(11, 16),
      temp_c: h.temperature_2m[i], feels_c: h.apparent_temperature[i],
      condition: WeatherIcons.wmoToText(h.weather_code[i]),
      isDay: h.is_day ? h.is_day[i] : 1,
      rainChance: h.precipitation_probability?.[i] ?? 0,
      precip_mm: h.precipitation?.[i] ?? 0,
      wind_kph: h.wind_speed_10m?.[i] ?? 0,
      uv: h.uv_index?.[i] ?? 0,
      humidity: h.relative_humidity_2m?.[i] ?? 50,
    });
  }

  const moonInfo = estimateMoonPhase(new Date());
  return {
    source: "Open-Meteo",
    location: { name, region, country, lat, lon, tzId: w.timezone || "UTC", localtime: cur.time },
    current: {
      temp_c: cur.temperature_2m, feels_c: cur.apparent_temperature,
      condition: WeatherIcons.wmoToText(cur.weather_code), isDay: cur.is_day,
      humidity: cur.relative_humidity_2m,
      dewpoint_c: estimateDewPoint(cur.temperature_2m, cur.relative_humidity_2m),
      wind_kph: cur.wind_speed_10m, gust_kph: cur.wind_gusts_10m ?? cur.wind_speed_10m * 1.3,
      wind_deg: cur.wind_direction_10m ?? 0, wind_dir: degToDir(cur.wind_direction_10m ?? 0),
      pressure_mb: cur.surface_pressure ?? 1013,
      vis_km: Number(((h.visibility?.[startIdx] ?? 10000) / 1000).toFixed(1)),
      cloud: cur.cloud_cover ?? 0, uv: h.uv_index?.[startIdx] ?? 0,
      precip_mm: d.precipitation_sum?.[0] ?? cur.precipitation ?? 0,
      rainChance: d.precipitation_probability_max?.[0] ?? 0,
    },
    astro: {
      sunrise: formatTime12(d.sunrise[0]), sunset: formatTime12(d.sunset[0]),
      moonPhase: moonInfo.name, moonIllum: moonInfo.illum,
    },
    aqi: {
      value: aq?.current?.us_aqi ?? null,
      pm25: aq?.current?.pm_2_5 != null ? Number(aq.current.pm_2_5).toFixed(1) : null,
      pm10: aq?.current?.pm10 != null ? Number(aq.current.pm10).toFixed(1) : null,
      o3: aq?.current?.ozone != null ? Number(aq.current.ozone).toFixed(1) : null,
      no2: aq?.current?.nitrogen_dioxide != null ? Number(aq.current.nitrogen_dioxide).toFixed(1) : null,
    },
    hourly,
    daily: d.time.map((dateStr, i) => ({
      date: dateStr, condition: WeatherIcons.wmoToText(d.weather_code[i]),
      min_c: d.temperature_2m_min[i], max_c: d.temperature_2m_max[i],
      rainChance: d.precipitation_probability_max?.[i] ?? 0,
      precip_mm: d.precipitation_sum?.[i] ?? 0,
      humidity: h.relative_humidity_2m?.[Math.min(i * 24 + 12, h.relative_humidity_2m.length - 1)] ?? 50,
      wind_kph: d.wind_speed_10m_max?.[i] ?? 0, uv: d.uv_index_max?.[i] ?? 0,
      sunrise: formatTime12(d.sunrise[i]), sunset: formatTime12(d.sunset[i]),
    })),
    alerts: [],
  };
}

async function searchCities(query) {
  if (!query || query.trim().length < 2) return [];
  if (state.useWeatherApi) {
    try {
      const res = await fetch(
        `${CONFIG.WEATHER_API_BASE}/search.json?key=${encodeURIComponent(CONFIG.WEATHER_API_KEY)}&q=${encodeURIComponent(query)}`
      );
      if (res.ok) {
        const items = await res.json();
        return items.slice(0, 6).map((x) => ({
          name: x.name, region: x.region, country: x.country, query: `${x.lat},${x.lon}`,
        }));
      }
    } catch {}
  }
  try {
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=6&language=en&format=json`
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data.results || []).map((x) => ({
      name: x.name, region: x.admin1 || "", country: x.country || "", query: `${x.latitude},${x.longitude}`,
    }));
  } catch {
    return [];
  }
}

async function reverseGeocode(lat, lon) {
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`
    );
    if (res.ok) {
      const d = await res.json();
      return {
        name: d.city || d.locality || d.principalSubdivision || `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
        region: d.principalSubdivision || "", country: d.countryName || "",
      };
    }
  } catch {}
  return { name: `${lat.toFixed(2)}°`, region: `${lon.toFixed(2)}°`, country: "Coordinates" };
}

/* ---------------- Math & Meta Helpers ---------------- */
function degToDir(deg) {
  const dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  return dirs[Math.round(deg / 22.5) % 16];
}
function estimateDewPoint(t, rh) {
  const a = 17.27, b = 237.7, alpha = (a * t) / (b + t) + Math.log(Math.max(rh, 1) / 100);
  return Math.round((b * alpha) / (a - alpha));
}
function pm25ToAqi(pm) {
  const bp = [[0, 12, 0, 50], [12.1, 35.4, 51, 100], [35.5, 55.4, 101, 150], [55.5, 150.4, 151, 200], [150.5, 250.4, 201, 300], [250.5, 500.4, 301, 500]];
  for (const [cl, ch, il, ih] of bp) {
    if (pm <= ch) return Math.round(((ih - il) / (ch - cl)) * (pm - cl) + il);
  }
  return 500;
}
function epaToAqi(epa) { return { 1: 30, 2: 75, 3: 125, 4: 175, 5: 250, 6: 350 }[epa] || 50; }
function formatTime12(isoStr) {
  if (!isoStr) return "--:--";
  const part = isoStr.includes("T") ? isoStr.split("T")[1] : isoStr;
  const [hStr, mStr] = part.split(":");
  let h = parseInt(hStr, 10);
  const ap = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${String(h).padStart(2, "0")}:${mStr} ${ap}`;
}
function parseTime12ToMinutes(str) {
  const m = String(str || "").trim().match(/(\d+):(\d+)\s*(AM|PM)?/i);
  if (!m) return null;
  let h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  const mer = (m[3] || "").toUpperCase();
  if (mer === "PM" && h < 12) h += 12;
  if (mer === "AM" && h === 12) h = 0;
  return h * 60 + min;
}
function estimateMoonPhase(date) {
  const syn = 29.53058867, ref = new Date("2000-01-06T18:14:00Z").getTime();
  const days = ((date.getTime() - ref) / 86400000) % syn;
  const p = (days < 0 ? days + syn : days) / syn;
  const illum = Math.round((1 - Math.cos(p * 2 * Math.PI)) * 50);
  let name = "New Moon";
  if (p < 0.06 || p >= 0.94) name = "New Moon";
  else if (p < 0.22) name = "Waxing Crescent";
  else if (p < 0.28) name = "First Quarter";
  else if (p < 0.47) name = "Waxing Gibbous";
  else if (p < 0.53) name = "Full Moon";
  else if (p < 0.72) name = "Waning Gibbous";
  else if (p < 0.78) name = "Last Quarter";
  else name = "Waning Crescent";
  return { name, illum };
}
function getAqiMeta(aqi) {
  if (aqi == null) return { label: "N/A", cls: "", advice: "Air quality data unavailable." };
  if (aqi <= 50) return { label: "Good", cls: "status-good", advice: "Fresh, clean air. Great for outdoor workouts!" };
  if (aqi <= 100) return { label: "Moderate", cls: "status-mod", advice: "Acceptable air quality for most people." };
  if (aqi <= 150) return { label: "Sensitive", cls: "status-warn", advice: "Sensitive groups should reduce prolonged outdoor activity." };
  if (aqi <= 200) return { label: "Unhealthy", cls: "status-bad", advice: "Limit heavy outdoor exercise; consider an N95 mask." };
  if (aqi <= 300) return { label: "Very Poor", cls: "status-bad", advice: "Stay indoors with air purification if possible." };
  return { label: "Hazardous", cls: "status-bad", advice: "Avoid outdoor activity; keep windows closed." };
}
function getUvMeta(uv) {
  if (uv < 3) return { label: "Low", cls: "status-good", advice: "Minimal sun protection required." };
  if (uv < 6) return { label: "Moderate", cls: "status-mod", advice: "Sunglasses & SPF 30+ recommended midday." };
  if (uv < 8) return { label: "High", cls: "status-warn", advice: "Seek shade 11 AM – 4 PM. Apply SPF 30+." };
  if (uv < 11) return { label: "Very High", cls: "status-bad", advice: "Hat, sunglasses & SPF 50+ essential." };
  return { label: "Extreme", cls: "status-bad", advice: "Avoid direct sun; burn risk is very high." };
}
function getBeaufort(kph) {
  if (kph < 2) return "Calm air";
  if (kph < 12) return "Light breeze";
  if (kph < 20) return "Gentle breeze";
  if (kph < 29) return "Moderate breeze";
  if (kph < 39) return "Fresh breeze";
  if (kph < 50) return "Strong breeze";
  if (kph < 62) return "Near gale";
  return "Strong gale";
}

/* ============================================================================
   2. WEB AUDIO SYNTHESIZED WEATHER SOUNDSCAPES (No MP3s needed!)
   ============================================================================ */
const WeatherAudio = (() => {
  let ctx = null;
  let master = null;
  let noiseNode = null;
  let filterNode = null;
  let lfoNode = null;
  let humOsc = null;
  let active = false;
  let currentMode = "stars";

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.0001;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return true;
  }

  function stopNodes() {
    try { noiseNode?.stop(); } catch {}
    try { lfoNode?.stop(); } catch {}
    try { humOsc?.stop(); } catch {}
    noiseNode = null; lfoNode = null; humOsc = null; filterNode = null;
  }

  function buildSoundscape(mode) {
    currentMode = mode;
    if (!active || !ensureContext()) return;
    stopNodes();

    // Generate soft pink-ish noise buffer
    const bufSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const out = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      out[i] = (b0 + b1 + b2 + white * 0.09) * 0.5;
    }

    noiseNode = ctx.createBufferSource();
    noiseNode.buffer = buffer;
    noiseNode.loop = true;

    filterNode = ctx.createBiquadFilter();
    const label = $("soundLabel");

    if (mode === "rain" || mode === "rain-heavy" || mode === "storm") {
      // Crisp rain hiss + soft low rumble
      filterNode.type = "bandpass";
      filterNode.frequency.value = mode === "rain" ? 1350 : 1050;
      filterNode.Q.value = 0.65;
      label.textContent = mode === "storm" ? "Storm Sound" : "Rain Sound";
    } else if (mode === "snow" || mode === "mist" || mode === "clouds") {
      // Gentle sweeping wind breeze
      filterNode.type = "lowpass";
      filterNode.frequency.value = 460;
      lfoNode = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfoNode.frequency.value = 0.14;
      lfoGain.gain.value = 210;
      lfoNode.connect(lfoGain).connect(filterNode.frequency);
      lfoNode.start();
      label.textContent = mode === "snow" ? "Winter Wind" : "Soft Breeze";
    } else {
      // Calm atmospheric drone shimmer (clear day / night)
      filterNode.type = "lowpass";
      filterNode.frequency.value = 320;
      humOsc = ctx.createOscillator();
      humOsc.type = "sine";
      humOsc.frequency.value = mode === "sun" ? 174.6 : 110;
      const humGain = ctx.createGain();
      humGain.gain.value = 0.06;
      humOsc.connect(humGain).connect(master);
      humOsc.start();
      label.textContent = mode === "sun" ? "Day Ambience" : "Night Calm";
    }

    noiseNode.connect(filterNode).connect(master);
    noiseNode.start();
    setVolume($("soundVolume").value);
  }

  function setVolume(pct) {
    if (!master || !ctx) return;
    const target = active ? Math.max(0.0001, (Number(pct) / 100) * 0.42) : 0.0001;
    master.gain.setTargetAtTime(target, ctx.currentTime, 0.18);
  }

  function toggle() {
    active = !active;
    $("soundBtn").classList.toggle("playing", active);
    $("soundIconOff").classList.toggle("hidden", active);
    $("soundIconOn").classList.toggle("hidden", !active);
    $("soundVolumeWrap").classList.toggle("hidden", !active);

    if (active) {
      buildSoundscape(currentMode);
      showToast(`Ambient sound ON · ${$("soundLabel").textContent} 🎧`, "success");
    } else {
      setVolume(0);
      setTimeout(stopNodes, 350);
      showToast("Ambient sound paused");
    }
  }

  function setMode(mode) {
    currentMode = mode;
    if (active) buildSoundscape(mode);
  }

  return { toggle, setMode, setVolume };
})();

/* ============================================================================
   3. VOICE SEARCH & LIVE ANCHOR BRIEFING (Web Speech API)
   ============================================================================ */
function startVoiceSearch() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    showToast("Voice search works best in Chrome / Edge.", "error");
    return;
  }
  const btn = $("voiceSearchBtn");
  const rec = new SR();
  rec.lang = state.lang === "hi" ? "en-IN" : "en-US";
  rec.interimResults = false;
  rec.maxAlternatives = 1;

  btn.classList.add("listening");
  showToast("Listening... Speak a city name 🎙️", "info", 2400);

  rec.onresult = (e) => {
    const raw = e.results[0][0].transcript
      .replace(/\b(weather|mausam|in|at|of|show|tell|me)\b/gi, "")
      .trim();
    if (raw) {
      $("cityInput").value = raw;
      loadCity(raw, true);
    }
  };
  rec.onerror = () => showToast("Couldn't catch that. Try again!", "error");
  rec.onend = () => btn.classList.remove("listening");
  rec.start();
}

function speakBriefing() {
  if (!("speechSynthesis" in window) || !state.data) {
    showToast("Voice briefing not supported in this browser.", "error");
    return;
  }
  const btn = $("speakBtn");
  if (speechSynthesis.speaking) {
    speechSynthesis.cancel();
    btn.classList.remove("speaking");
    return;
  }

  const d = state.data;
  const temp = `${fmtTemp(d.current.temp_c)} degrees ${state.unit === "F" ? "Fahrenheit" : "Celsius"}`;
  const aqiText = d.aqi.value != null ? `Air quality index is ${d.aqi.value}.` : "";
  const msg =
    state.lang === "hi"
      ? `${d.location.name} mein abhi mausam ${d.current.condition} hai. Temperature ${temp} hai, aur feels like ${fmtTemp(d.current.feels_c)} degree. Nami ${Math.round(d.current.humidity)} percent, aur baarish ke chance ${Math.round(d.current.rainChance)} percent hain. ${aqiText}`
      : `Live briefing for ${d.location.name}. Currently ${d.current.condition} at ${temp}, feeling like ${fmtTemp(d.current.feels_c)}. Today's high is ${fmtTemp(d.daily[0].max_c)} and low is ${fmtTemp(d.daily[0].min_c)}. Rain chance is ${Math.round(d.current.rainChance)} percent. ${aqiText}`;

  const utter = new SpeechSynthesisUtterance(msg);
  utter.rate = 1.0;
  utter.lang = state.lang === "hi" ? "en-IN" : "en-US";
  utter.onstart = () => btn.classList.add("speaking");
  utter.onend = () => btn.classList.remove("speaking");
  utter.onerror = () => btn.classList.remove("speaking");
  speechSynthesis.speak(utter);
}

/* ============================================================================
   4. AMBIENT WEATHER CANVAS PARTICLES
   ============================================================================ */
const WeatherFX = (() => {
  const canvas = $("weatherCanvas");
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0, mode = "stars", particles = [], flashAlpha = 0, rafId = null;

  function resize() { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; }

  function seed(nextMode) {
    mode = nextMode;
    particles = [];
    const density = Math.min(1.4, Math.max(0.7, (w * h) / 1400000));
    if (mode === "rain" || mode === "rain-heavy" || mode === "storm") {
      const count = Math.round((mode === "rain" ? 105 : 185) * density);
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w, y: Math.random() * h,
          len: 14 + Math.random() * 20, speed: (mode === "rain" ? 12 : 18) + Math.random() * 7,
          alpha: 0.16 + Math.random() * 0.28,
        });
      }
    } else if (mode === "snow") {
      const count = Math.round(95 * density);
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w, y: Math.random() * h, r: 1.5 + Math.random() * 3.6,
          vy: 0.7 + Math.random() * 1.4, vx: (Math.random() - 0.5) * 0.8,
          phase: Math.random() * Math.PI * 2, alpha: 0.4 + Math.random() * 0.5,
        });
      }
    } else if (mode === "stars") {
      const count = Math.round(105 * density);
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w, y: Math.random() * h * 0.78,
          r: 0.7 + Math.random() * 1.8, twinkleSpeed: 0.015 + Math.random() * 0.025,
          phase: Math.random() * Math.PI * 2,
        });
      }
    } else {
      const count = mode === "sun" ? 32 : 14;
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w, y: Math.random() * h,
          r: mode === "sun" ? 2 + Math.random() * 4.2 : 95 + Math.random() * 130,
          vx: (mode === "sun" ? 0.18 : 0.22) + Math.random() * 0.25,
          vy: mode === "sun" ? -0.15 + Math.random() * 0.3 : 0,
          alpha: mode === "sun" ? 0.14 + Math.random() * 0.2 : 0.04 + Math.random() * 0.03,
        });
      }
    }
  }

  function frame() {
    ctx.clearRect(0, 0, w, h);
    if (!state.effectsEnabled) { rafId = requestAnimationFrame(frame); return; }

    if (mode === "rain" || mode === "rain-heavy" || mode === "storm") {
      ctx.lineWidth = 1.3; ctx.lineCap = "round";
      for (const p of particles) {
        ctx.strokeStyle = `rgba(186,230,253,${p.alpha})`;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.len * 0.22, p.y + p.len); ctx.stroke();
        p.x -= p.speed * 0.22; p.y += p.speed;
        if (p.y > h + 20) { p.y = -20; p.x = Math.random() * (w + 180); }
      }
      if (mode === "storm") {
        if (Math.random() < 0.0045) flashAlpha = 0.24;
        if (flashAlpha > 0.005) { ctx.fillStyle = `rgba(255,255,255,${flashAlpha})`; ctx.fillRect(0, 0, w, h); flashAlpha *= 0.88; }
      }
    } else if (mode === "snow") {
      for (const p of particles) {
        p.phase += 0.02; p.x += p.vx + Math.sin(p.phase) * 0.4; p.y += p.vy;
        ctx.fillStyle = `rgba(240,249,255,${p.alpha})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        if (p.y > h + 10) { p.y = -10; p.x = Math.random() * w; }
      }
    } else if (mode === "stars") {
      for (const p of particles) {
        p.phase += p.twinkleSpeed;
        ctx.fillStyle = `rgba(255,255,255,${0.22 + (Math.sin(p.phase) + 1) * 0.36})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
    } else if (mode === "sun") {
      for (const p of particles) {
        p.x += p.vx; p.y += p.vy;
        if (p.x > w + 20) p.x = -20;
        if (p.y < -20) p.y = h + 20;
        if (p.y > h + 20) p.y = -20;
        ctx.fillStyle = `rgba(255,241,168,${p.alpha})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      for (const p of particles) {
        p.x += p.vx; if (p.x - p.r > w) p.x = -p.r;
        const g = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, p.r);
        g.addColorStop(0, `rgba(226,232,240,${p.alpha})`);
        g.addColorStop(1, "rgba(226,232,240,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
    }
    rafId = requestAnimationFrame(frame);
  }

  function init() {
    resize();
    window.addEventListener("resize", () => { resize(); seed(mode); });
    seed("stars");
    if (!rafId) rafId = requestAnimationFrame(frame);
  }

  return { init, setMode: seed };
})();

/* ============================================================================
   5. LEAFLET + RAINVIEWER ANIMATED RADAR TIME-LAPSE STUDIO
   ============================================================================ */
const WeatherMap = (() => {
  let map = null, marker = null, activeOverlay = null, satOverlay = null;
  let radarHost = "https://tilecache.rainviewer.com";
  let radarFrames = []; // past + nowcast frames
  let satFrames = [];
  let frameIdx = 0;
  let playTimer = null;

  function init() {
    if (typeof L === "undefined") {
      $("weatherMap").innerHTML = `<div style="display:grid;place-items:center;height:100%;color:#94a3b8;">Map requires internet connection.</div>`;
      return;
    }
    map = L.map("weatherMap", { zoomControl: true, scrollWheelZoom: false, worldCopyJump: true }).setView([28.6139, 77.209], 7);
    // Free Esri World Dark Gray Base (no API key required!)
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}", {
      attribution: "&copy; Esri &copy; RainViewer", maxZoom: 16,
    }).addTo(map);
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}", {
      maxZoom: 16, opacity: 0.85,
    }).addTo(map);
    map.on("click", (e) => loadCity(`${e.latlng.lat.toFixed(4)},${e.latlng.lng.toFixed(4)}`, true));
    fetchRainViewer();
  }

  async function fetchRainViewer() {
    try {
      const res = await fetch("https://api.rainviewer.com/public/weather-maps.json");
      if (!res.ok) return;
      const d = await res.json();
      radarHost = d.host || radarHost;
      const past = d.radar?.past || [];
      const nowcast = d.radar?.nowcast || [];
      radarFrames = [...past, ...nowcast];
      satFrames = d.satellite?.infrared || [];

      const slider = $("radarSlider");
      if (radarFrames.length) {
        slider.max = String(radarFrames.length - 1);
        frameIdx = Math.max(0, past.length - 1);
        slider.value = String(frameIdx);
        $("radarTimestamp").textContent = `${radarFrames.length} animated radar frames ready (past + forecast)`;
      }
      applyLayer(state.mapLayer);
    } catch {
      $("radarTimestamp").textContent = "Interactive map active (click any location)";
    }
  }

  function showFrame(idx) {
    if (!map) return;
    frameIdx = idx;
    if (activeOverlay) { map.removeLayer(activeOverlay); activeOverlay = null; }
    if (satOverlay) { map.removeLayer(satOverlay); satOverlay = null; }

    if (state.mapLayer === "radar" && radarFrames[idx]) {
      const f = radarFrames[idx];
      activeOverlay = L.tileLayer(`${radarHost}${f.path}/256/{z}/{x}/{y}/2/1_1.png`, { opacity: 0.68, zIndex: 5 }).addTo(map);
      const t = new Date(f.time * 1000);
      const diffMin = Math.round((f.time * 1000 - Date.now()) / 60000);
      const tag = Math.abs(diffMin) < 10 ? "LIVE" : diffMin > 0 ? `+${diffMin}m` : `${diffMin}m`;
      $("radarFrameTime").textContent = `${t.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · ${tag}`;
      $("radarSlider").value = String(idx);
    } else if (state.mapLayer === "satellite" && satFrames.length) {
      const f = satFrames[satFrames.length - 1];
      satOverlay = L.tileLayer(`${radarHost}${f.path}/256/{z}/{x}/{y}/0/0_0.png`, { opacity: 0.6, zIndex: 5 }).addTo(map);
      $("radarFrameTime").textContent = "IR CLOUD";
    } else {
      $("radarFrameTime").textContent = "BASE MAP";
    }
  }

  function applyLayer(layer) {
    state.mapLayer = layer;
    $("radarLegend").classList.toggle("hidden", layer !== "radar");
    $("radarPlayer").classList.toggle("hidden", layer !== "radar" || radarFrames.length < 2);
    if (layer !== "radar") stopPlay();
    showFrame(frameIdx);
  }

  function togglePlay() {
    if (playTimer) { stopPlay(); return; }
    if (!radarFrames.length) return;
    $("radarPlayBtn").textContent = "❚❚";
    playTimer = setInterval(() => {
      const next = (frameIdx + 1) % radarFrames.length;
      showFrame(next);
    }, 650);
  }

  function stopPlay() {
    if (playTimer) { clearInterval(playTimer); playTimer = null; }
    $("radarPlayBtn").textContent = "▶";
  }

  function focus(lat, lon, label) {
    if (!map) return;
    $("mapCoords").textContent = `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? "N" : "S"}, ${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? "E" : "W"}`;
    const icon = L.divIcon({ className: "", html: `<div class="pulse-marker"></div>`, iconSize: [18, 18], iconAnchor: [9, 9] });
    if (marker) marker.setLatLng([lat, lon]);
    else marker = L.marker([lat, lon], { icon }).addTo(map);
    marker.bindTooltip(label, { direction: "top", offset: [0, -10] });
    map.setView([lat, lon], 7, { animate: true });
  }

  function recenter() {
    if (state.data && map) map.setView([state.data.location.lat, state.data.location.lon], 7, { animate: true });
  }

  return { init, focus, applyLayer, recenter, togglePlay, showFrame };
})();

/* ============================================================================
   6. INTERACTIVE 24-HOUR SVG AREA CHART + GOLDEN WINDOWS
   ============================================================================ */
function renderGoldenWindows(data) {
  const { hourly, astro } = data;
  // 1. Best Workout Hour (coolest dry, low UV)
  const scored = hourly.slice(0, 18).map((h) => {
    let s = 100 - Math.abs(h.temp_c - 20) * 3 - h.rainChance * 0.9 - (h.uv > 6 ? 20 : 0);
    return { h, s };
  }).sort((a, b) => b.s - a.s);
  const bestRun = scored[0]?.h;

  // 2. Next Rain Countdown
  const rainHrIdx = hourly.findIndex((h) => h.rainChance >= 45);
  const rainText = rainHrIdx === 0 ? (state.lang === "hi" ? "Abhi chance" : "Likely now")
    : rainHrIdx > 0 ? (state.lang === "hi" ? `${rainHrIdx}h baad (${hourly[rainHrIdx].hourLabel})` : `In ${rainHrIdx}h (${hourly[rainHrIdx].hourLabel})`)
    : (state.lang === "hi" ? "Agle 24h saaf" : "Clear next 24h");

  // 3. Golden Hour Photo Window (around sunset)
  const ssMin = parseTime12ToMinutes(astro.sunset);
  let goldenText = astro.sunset;
  if (ssMin != null) {
    const start = Math.max(0, ssMin - 45);
    const fmt = (m) => {
      let hh = Math.floor(m / 60) % 24, mm = m % 60;
      const ap = hh >= 12 ? "PM" : "AM"; hh = hh % 12 || 12;
      return `${hh}:${String(mm).padStart(2, "0")} ${ap}`;
    };
    goldenText = fmt(start);
  }

  $("goldenWindows").innerHTML = `
    <div class="gw-pill">
      <span class="gw-emoji">🏃</span>
      <div><div class="gw-label">${state.lang === "hi" ? "Best Workout" : "Best Workout"}</div><div class="gw-val">${bestRun ? `${bestRun.hourLabel} (${fmtTemp(bestRun.temp_c)}°)` : "--"}</div></div>
    </div>
    <div class="gw-pill">
      <span class="gw-emoji">🌧️</span>
      <div><div class="gw-label">${state.lang === "hi" ? "Next Rain" : "Next Rain"}</div><div class="gw-val">${rainText}</div></div>
    </div>
    <div class="gw-pill">
      <span class="gw-emoji">📸</span>
      <div><div class="gw-label">Golden Hour</div><div class="gw-val">${goldenText}</div></div>
    </div>`;
}

function renderHourlyChart(hourly) {
  const svg = $("hourlyChart");
  const tooltip = $("chartTooltip");
  if (!hourly || hourly.length < 2) return;

  const metric = state.chartMetric;
  const wrap = $("hourlyChartWrap");
  const W = Math.max(320, Math.round(wrap.clientWidth || 800));
  const H = Math.max(190, Math.round(wrap.clientHeight || 210));
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const padL = 34, padR = 22, padT = 28, padB = 34;

  const getVal = (h) => {
    if (metric === "rain") return h.rainChance;
    if (metric === "wind") return state.unit === "F" ? Math.round(h.wind_kph * 0.621) : Math.round(h.wind_kph);
    if (metric === "uv") return Number((h.uv ?? 0).toFixed(1));
    return fmtTemp(h.temp_c);
  };
  const unitSuffix = () =>
    metric === "rain" ? "%" : metric === "wind" ? (state.unit === "F" ? " mph" : " km/h") : metric === "uv" ? "" : "°";

  const pal = {
    temp: { stroke: "#fbbf24", fillA: "rgba(251,191,36,0.45)", fillB: "rgba(251,191,36,0.02)" },
    rain: { stroke: "#38bdf8", fillA: "rgba(56,189,248,0.48)", fillB: "rgba(56,189,248,0.02)" },
    wind: { stroke: "#34d399", fillA: "rgba(52,211,153,0.44)", fillB: "rgba(52,211,153,0.02)" },
    uv:   { stroke: "#c084fc", fillA: "rgba(192,132,252,0.45)", fillB: "rgba(192,132,252,0.02)" },
  }[metric];

  const vals = hourly.map(getVal);
  let minV = Math.min(...vals), maxV = Math.max(...vals);
  if (metric === "rain") { minV = 0; maxV = Math.max(100, maxV); }
  else if (metric === "uv") { minV = 0; maxV = Math.max(10, maxV); }
  else if (minV === maxV) { minV -= 2; maxV += 2; }
  else { const p = (maxV - minV) * 0.18; minV -= p; maxV += p; }

  const pts = hourly.map((h, i) => ({
    x: padL + (i / (hourly.length - 1)) * (W - padL - padR),
    y: padT + (1 - (vals[i] - minV) / (maxV - minV)) * (H - padT - padB),
    val: vals[i], data: h,
  }));

  let linePath = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i], p1 = pts[i + 1], cx = (p0.x + p1.x) / 2;
    linePath += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  const areaPath = `${linePath} L ${pts[pts.length - 1].x} ${H - padB} L ${pts[0].x} ${H - padB} Z`;

  const gridLines = [0, 0.5, 1].map((t) => {
    const y = padT + t * (H - padT - padB);
    return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="rgba(255,255,255,0.08)" stroke-dasharray="4 4"/>
      <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="rgba(255,255,255,0.5)" font-size="11" font-family="JetBrains Mono, monospace">${Math.round(maxV - t * (maxV - minV))}</text>`;
  }).join("");

  const step = W < 480 ? 4 : 3;
  const labels = pts.filter((_, i) => i % step === 0 || i === pts.length - 1).map((p, idx) => `
    <text x="${p.x}" y="${H - 10}" text-anchor="middle" fill="rgba(255,255,255,0.65)" font-size="11" font-family="JetBrains Mono, monospace">${idx === 0 ? "Now" : p.data.hourLabel}</text>
    <text x="${p.x}" y="${p.y - 11}" text-anchor="middle" fill="#fff" font-size="11.5" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">${p.val}${unitSuffix()}</text>`).join("");

  const rainBars = metric === "temp"
    ? pts.map((p) => {
        const bh = (p.data.rainChance / 100) * 44;
        return bh < 2 ? "" : `<rect x="${p.x - 4}" y="${H - padB - bh}" width="8" height="${bh}" rx="3" fill="rgba(56,189,248,0.28)" />`;
      }).join("") : "";

  svg.innerHTML = `
    <defs><linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${pal.fillA}"/><stop offset="100%" stop-color="${pal.fillB}"/>
    </linearGradient></defs>
    ${gridLines}${rainBars}
    <path d="${areaPath}" fill="url(#chartGrad)" />
    <path d="${linePath}" fill="none" stroke="${pal.stroke}" stroke-width="3.2" stroke-linecap="round"/>
    ${pts.map((p, i) => `<circle cx="${p.x}" cy="${p.y}" r="${i % step === 0 ? 4 : 2.5}" fill="#fff" stroke="${pal.stroke}" stroke-width="2" opacity="${i % step === 0 ? 1 : 0.55}"/>`).join("")}
    ${labels}
    <line id="hoverGuide" x1="0" y1="${padT}" x2="0" y2="${H - padB}" stroke="rgba(255,255,255,0.45)" stroke-width="1.5" stroke-dasharray="3 3" opacity="0"/>
    <circle id="hoverDot" cx="0" cy="0" r="6" fill="#fff" stroke="${pal.stroke}" stroke-width="3" opacity="0"/>`;

  const guide = svg.querySelector("#hoverGuide"), dot = svg.querySelector("#hoverDot");
  const onMove = (clientX) => {
    const rect = wrap.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * W;
    let nearest = pts[0], best = Infinity;
    for (const p of pts) { const d = Math.abs(p.x - relX); if (d < best) { best = d; nearest = p; } }
    guide.setAttribute("x1", nearest.x); guide.setAttribute("x2", nearest.x); guide.setAttribute("opacity", "1");
    dot.setAttribute("cx", nearest.x); dot.setAttribute("cy", nearest.y); dot.setAttribute("opacity", "1");
    tooltip.classList.remove("hidden");
    tooltip.style.left = `${(nearest.x / W) * 100}%`;
    tooltip.style.top = `${Math.max(18, (nearest.y / H) * 100)}%`;
    tooltip.innerHTML = `<div class="tt-time">${nearest.data.hourLabel}</div><div class="tt-val">${nearest.val}${unitSuffix()}</div><div class="tt-extra">${nearest.data.condition} · 💧 ${nearest.data.rainChance}%</div>`;
  };
  wrap.onmousemove = (e) => onMove(e.clientX);
  wrap.ontouchmove = (e) => { if (e.touches[0]) onMove(e.touches[0].clientX); };
  wrap.onmouseleave = () => { guide.setAttribute("opacity", "0"); dot.setAttribute("opacity", "0"); tooltip.classList.add("hidden"); };
}

/* ============================================================================
   7. SMART OUTFIT & ESSENTIALS AI + TRIP ROUTE PLANNER + PNG CARD EXPORT
   ============================================================================ */
function renderOutfitAI(data) {
  const { current, aqi } = data;
  const hi = state.lang === "hi";
  const items = [];

  if (current.temp_c <= 10) {
    items.push({ emoji: "🧥", name: hi ? "Warm Jacket" : "Heavy Jacket", reason: hi ? "Thand zyada hai" : "Cold air outside" });
    items.push({ emoji: "🧣", name: hi ? "Scarf / Cap" : "Beanie & Scarf", reason: hi ? "Garmi bachaye" : "Retain body heat" });
  } else if (current.temp_c <= 18) {
    items.push({ emoji: "🧶", name: hi ? "Hoodie / Layer" : "Light Jacket", reason: hi ? "Halki thand" : "Crisp mild breeze" });
  } else if (current.temp_c >= 30) {
    items.push({ emoji: "👕", name: hi ? "Cotton Tee" : "Breathable Tee", reason: hi ? "Garmi me cool" : "Stay cool & airy" });
    items.push({ emoji: "💧", name: hi ? "Paani Bottle" : "Water Bottle", reason: hi ? "Hydrated raho" : "Beat dehydration" });
  } else {
    items.push({ emoji: "👔", name: hi ? "Smart Casual" : "Light Layers", reason: hi ? "Mast mausam" : "Comfortable temp" });
  }

  if (current.rainChance >= 40 || current.condition.toLowerCase().includes("rain")) {
    items.push({ emoji: "☂️", name: hi ? "Chhata (Umbrella)" : "Umbrella", reason: `${Math.round(current.rainChance)}% ${hi ? "baarish chance" : "rain risk"}` });
    items.push({ emoji: "👟", name: hi ? "Waterproof Shoes" : "Grip Footwear", reason: hi ? "Geele roads" : "Wet pavement" });
  }
  if (current.uv >= 5) {
    items.push({ emoji: "🕶️", name: "Sunglasses", reason: `UV ${Number(current.uv).toFixed(0)} ${hi ? "tez hai" : "exposure"}` });
    items.push({ emoji: "🧴", name: "SPF 30+ Cream", reason: hi ? "Sun protection" : "UV skin shield" });
  }
  if (aqi.value != null && aqi.value >= 140) {
    items.push({ emoji: "😷", name: "N95 Mask", reason: `AQI ${aqi.value}` });
  }
  if (current.humidity < 35) {
    items.push({ emoji: "💄", name: "Lip Balm", reason: hi ? "Dry hawa" : "Low humidity" });
  }

  // Ensure at least 4 tidy items
  if (items.length < 4) {
    items.push({ emoji: "👟", name: hi ? "Comfy Sneakers" : "Sneakers", reason: hi ? "Walk ready" : "All-day comfort" });
  }
  if (items.length < 4) {
    items.push({ emoji: "🎒", name: hi ? "Light Bag" : "Daypack", reason: hi ? "Saara gear saath" : "Carry essentials" });
  }

  // Compute comfort score 1-10
  let score = 10;
  if (current.temp_c < 8 || current.temp_c > 35) score -= 2.5;
  else if (current.temp_c < 14 || current.temp_c > 30) score -= 1;
  if (current.rainChance >= 60) score -= 2;
  else if (current.rainChance >= 35) score -= 1;
  if (aqi.value != null && aqi.value > 200) score -= 2.5;
  else if (aqi.value != null && aqi.value > 120) score -= 1;
  if (current.wind_kph > 40) score -= 1;
  const finalScore = Math.max(1, Math.min(10, score)).toFixed(1);

  $("comfortBadge").textContent = `Comfort ${finalScore}/10`;
  $("outfitGrid").innerHTML = items.slice(0, 6).map((it) => `
    <div class="outfit-item">
      <span class="outfit-emoji">${it.emoji}</span>
      <span class="outfit-name">${it.name}</span>
      <span class="outfit-reason">${it.reason}</span>
    </div>`).join("");

  $("outfitSummary").textContent = hi
    ? `Aaj ${data.location.name} ke liye comfort score ${finalScore}/10 hai. ${finalScore >= 7.5 ? "Bahar nikalne ke liye mast din!" : "Thodi taiyari karke bahar jayein."}`
    : `Today's outdoor comfort score in ${data.location.name} is ${finalScore}/10. ${finalScore >= 7.5 ? "Ideal conditions for going out." : "Pack the essentials above before heading out."}`;
}

async function checkRouteWeather() {
  const fromVal = ($("routeFrom").value.trim() || state.data?.location?.name || CONFIG.DEFAULT_CITY);
  const toVal = $("routeTo").value.trim();
  const out = $("routeResult");
  if (!toVal) { showToast("Enter a destination city first!", "error"); return; }

  out.innerHTML = `<p class="route-placeholder">Comparing live weather: <strong>${fromVal}</strong> ⇄ <strong>${toVal}</strong>...</p>`;
  try {
    const [a, b] = await Promise.all([fetchWeather(fromVal), fetchWeather(toVal)]);
    const diffC = b.current.temp_c - a.current.temp_c;
    const diffDisp = state.unit === "F" ? Math.round(diffC * 9 / 5) : Math.round(diffC);
    const hotter = diffDisp > 0 ? `+${diffDisp}${fmtTempUnit()} warmer` : diffDisp < 0 ? `${diffDisp}${fmtTempUnit()} cooler` : "Same temp";

    const verdict =
      b.current.rainChance >= 60 ? `🌧️ Pack rain gear — ${b.location.name} has ${Math.round(b.current.rainChance)}% rain chance.`
      : b.current.temp_c < a.current.temp_c - 6 ? `🧥 ${b.location.name} is noticeably cooler than ${a.location.name} — pack warm layers!`
      : b.current.temp_c > a.current.temp_c + 6 ? `🕶️ ${b.location.name} is much warmer — bring light clothes & sunglasses!`
      : `✨ Great travel weather across both ${a.location.name} and ${b.location.name}!`;

    out.innerHTML = `
      <div class="route-compare-box">
        <div class="rc-city">
          <div class="rc-icon">${WeatherIcons.getSVG(a.current.condition, a.current.isDay)}</div>
          <div class="rc-name">${a.location.name}</div>
          <div class="rc-temp">${fmtTemp(a.current.temp_c)}${fmtTempUnit()}</div>
          <div class="rc-meta">${a.current.condition} · AQI ${a.aqi.value ?? "--"}</div>
        </div>
        <div class="rc-delta">Δ ${hotter}</div>
        <div class="rc-city">
          <div class="rc-icon">${WeatherIcons.getSVG(b.current.condition, b.current.isDay)}</div>
          <div class="rc-name">${b.location.name}</div>
          <div class="rc-temp">${fmtTemp(b.current.temp_c)}${fmtTempUnit()}</div>
          <div class="rc-meta">${b.current.condition} · AQI ${b.aqi.value ?? "--"}</div>
        </div>
      </div>
      <div class="route-verdict">${verdict}</div>`;
  } catch (err) {
    out.innerHTML = `<p class="route-placeholder" style="color:#fca5a5;">Could not load route: ${err.message}</p>`;
  }
}

/* ---------------- Export Gorgeous Shareable PNG Weather Card ---------------- */
function exportSnapshotCard() {
  if (!state.data) return;
  const d = state.data;
  const canvas = $("shareCanvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;

  // Dynamic gradient backdrop
  const grad = ctx.createLinearGradient(0, 0, W, H);
  if (!d.current.isDay) {
    grad.addColorStop(0, "#0b1120"); grad.addColorStop(0.55, "#1e1b4b"); grad.addColorStop(1, "#312e81");
  } else if (d.current.condition.toLowerCase().includes("rain")) {
    grad.addColorStop(0, "#082f49"); grad.addColorStop(1, "#0284c7");
  } else {
    grad.addColorStop(0, "#0f4c81"); grad.addColorStop(0.6, "#1d70b8"); grad.addColorStop(1, "#38bdf8");
  }
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);

  // Decorative glow circle
  const glow = ctx.createRadialGradient(840, 180, 20, 840, 180, 320);
  glow.addColorStop(0, "rgba(255,220,120,0.42)"); glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

  // Glass card frame
  ctx.fillStyle = "rgba(255,255,255,0.1)";
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(54, 54, W - 108, H - 108, 36); ctx.fill(); ctx.stroke();

  // Brand
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = "700 24px sans-serif";
  ctx.fillText("SKYPULSE STUDIO · LIVE SNAPSHOT", 104, 118);

  // City & Country
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 58px sans-serif";
  ctx.fillText(d.location.name, 104, 210);
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = "500 26px sans-serif";
  ctx.fillText([d.location.region, d.location.country].filter(Boolean).join(", "), 104, 254);

  // Big Temp
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 164px sans-serif";
  ctx.fillText(`${fmtTemp(d.current.temp_c)}${fmtTempUnit()}`, 104, 428);

  // Condition right side
  ctx.fillStyle = "#fde047";
  ctx.font = "700 36px sans-serif";
  ctx.fillText(d.current.condition, 620, 320);
  ctx.fillStyle = "rgba(255,255,255,0.88)";
  ctx.font = "600 26px monospace";
  ctx.fillText(`H: ${fmtTemp(d.daily[0].max_c)}°   L: ${fmtTemp(d.daily[0].min_c)}°`, 620, 370);
  ctx.fillText(`Humidity: ${Math.round(d.current.humidity)}%`, 620, 416);
  ctx.fillText(`Wind: ${fmtSpeed(d.current.wind_kph)}`, 620, 458);
  ctx.fillText(`AQI: ${d.aqi.value ?? "N/A"}   UV: ${Number(d.current.uv).toFixed(1)}`, 620, 500);

  // Download PNG
  const a = document.createElement("a");
  a.download = `SkyPulse-${d.location.name.replace(/\s+/g, "-")}.png`;
  a.href = canvas.toDataURL("image/png");
  a.click();
  showToast(`Downloaded snapshot for ${d.location.name}! 📸`, "success");
}

/* ============================================================================
   8. MAIN UI RENDERERS
   ============================================================================ */
function renderAll(data) {
  state.data = data;

  // Dynamic living theme + canvas effects + ambient audio mood
  document.body.className = WeatherIcons.resolveTheme(data.current.condition, data.current.isDay);
  const fxMode = WeatherIcons.resolveEffect(data.current.condition, data.current.isDay);
  WeatherFX.setMode(fxMode);
  WeatherAudio.setMode(fxMode);

  // Dynamic temperature color gradient for Hero display
  const tc = data.current.temp_c;
  const tGrad =
    tc <= 8 ? "linear-gradient(135deg,#e0f2fe 20%,#38bdf8 100%)"
    : tc <= 19 ? "linear-gradient(135deg,#ffffff 25%,#5eead4 100%)"
    : tc <= 30 ? "linear-gradient(135deg,#fffbeb 20%,#fde047 100%)"
    : "linear-gradient(135deg,#fef08a 15%,#fb7185 100%)";
  document.documentElement.style.setProperty("--temp-grad", tGrad);

  $("dataSourceBadge").textContent = data.source === "WeatherAPI" ? "Studio · WeatherAPI" : "Studio · Open-Meteo";

  renderHero(data);
  renderGoldenWindows(data);
  renderHourlyChart(data.hourly);
  renderHourlyStrip(data.hourly);
  renderDaily(data.daily);
  renderOutfitAI(data);
  renderMetrics(data);
  renderLifestyle(data);
  renderAlerts(data);
  state.favTemps[data.location.name.toLowerCase()] = { temp_c: data.current.temp_c };
  renderFavoritesBar();
  startLocalClock(data.location.tzId);

  if (!$("routeFrom").value) $("routeFrom").value = data.location.name;

  WeatherMap.focus(data.location.lat, data.location.lon, `${data.location.name} · ${fmtTemp(data.current.temp_c)}${fmtTempUnit()}`);
  $("lastUpdatedText").textContent = `Live · ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
}

function renderHero(data) {
  const { location, current, daily, aqi } = data;
  $("cityName").textContent = location.name;
  $("regionCountry").textContent = [location.region, location.country].filter(Boolean).join(", ");
  $("dayNightBadge").textContent = current.isDay ? "☀ DAY" : "🌙 NIGHT";
  $("heroIcon").innerHTML = WeatherIcons.getSVG(current.condition, current.isDay);
  animateNumber($("currentTemp"), fmtTemp(current.temp_c));
  $("currentTempUnit").textContent = fmtTempUnit();
  $("conditionText").textContent = current.condition;
  $("todayHigh").textContent = `↑ ${fmtTemp(daily[0].max_c)}°`;
  $("todayLow").textContent = `↓ ${fmtTemp(daily[0].min_c)}°`;
  $("feelsLike").textContent = `Feels ${fmtTemp(current.feels_c)}°`;
  $("heroHumidity").textContent = `${Math.round(current.humidity)}%`;
  $("heroWind").textContent = fmtSpeed(current.wind_kph);
  $("heroRain").textContent = `${Math.round(current.rainChance)}%`;
  $("heroAqi").textContent = aqi.value != null ? `${aqi.value}` : "N/A";
  $("favoriteBtn").classList.toggle("saved", state.favorites.some((f) => f.toLowerCase() === location.name.toLowerCase()));
  renderHeroAdvice(data);
}

function renderHeroAdvice(data) {
  const { current, aqi } = data;
  const hi = state.lang === "hi";
  const c = current.condition.toLowerCase();
  let emoji = "✨", text = hi ? "Mausam badhiya hai — bahar ghoomne ke liye mast time!" : "Pleasant weather right now — great time to head outside.";
  if (c.includes("thunder") || c.includes("storm")) {
    emoji = "⛈️"; text = hi ? "Aandhi-toofan ka khatra hai — ghar pe surakshit rahein!" : "Thunderstorm nearby — avoid open fields & carry waterproof gear.";
  } else if (c.includes("rain") || c.includes("drizzle") || current.rainChance >= 60) {
    emoji = "☂️"; text = hi ? "Baarish ke pakke chances — chhata saath zaroor rakhna!" : "High rain chance today — pack an umbrella and plan extra commute time.";
  } else if (aqi.value != null && aqi.value >= 150) {
    emoji = "😷"; text = hi ? `Hawa kharab hai (AQI ${aqi.value}) — mask lagakar hi bahar niklein.` : `Poor air quality (AQI ${aqi.value}) — wear an N95 mask outdoors.`;
  } else if (current.temp_c >= 36) {
    emoji = "🥵"; text = hi ? "Kadak dhoop aur garmi — paani peete raho, cotton kapde pehno." : "Intense heat — stay hydrated & avoid midday sun.";
  } else if (current.temp_c <= 8) {
    emoji = "🧥"; text = hi ? "Kafi thand hai bhai — jacket aur warm layers pehno!" : "Chilly outside — layer up with a warm jacket or hoodie.";
  } else if (current.uv >= 7) {
    emoji = "🕶️"; text = hi ? `Tez UV (${current.uv.toFixed(1)}) — sunglasses & sunscreen zaroori hai.` : `Strong UV (${current.uv.toFixed(1)}) — wear sunglasses & SPF 30+.`;
  } else if (!current.isDay) {
    emoji = "🌙"; text = hi ? "Shaant raat hai — aaram se chill karo ya walk pe niklo." : "Calm evening — comfortable for relaxing or a late-night walk.";
  }
  $("adviceEmoji").textContent = emoji;
  $("adviceText").textContent = text;
}

function renderHourlyStrip(hourly) {
  $("hourlyStrip").innerHTML = hourly.slice(0, 16).map((h, idx) => `
    <div class="hour-item ${idx === 0 ? "now" : ""}" title="${h.condition} · Feels ${fmtTemp(h.feels_c)}°">
      <span class="hr-time">${idx === 0 ? "Now" : h.hourLabel}</span>
      <div class="hr-icon">${WeatherIcons.getSVG(h.condition, h.isDay)}</div>
      <span class="hr-temp">${fmtTemp(h.temp_c)}°</span>
      <span class="hr-rain">${h.rainChance > 0 ? `💧 ${h.rainChance}%` : ""}</span>
    </div>`).join("");
}

function renderDaily(daily) {
  const minAll = Math.min(...daily.map((d) => d.min_c));
  const maxAll = Math.max(...daily.map((d) => d.max_c));
  const span = Math.max(1, maxAll - minAll);
  $("weekRangeBadge").textContent = `${fmtTemp(minAll)}° – ${fmtTemp(maxAll)}°`;
  $("dailyForecastList").innerHTML = daily.map((d, idx) => {
    const dt = new Date(d.date + "T12:00:00");
    const dayLbl = idx === 0 ? "Today" : dt.toLocaleDateString("en-US", { weekday: "short" });
    const dateSm = dt.toLocaleDateString("en-US", { day: "numeric", month: "short" });
    return `
      <div class="day-row ${idx === 0 ? "open" : ""}">
        <div class="day-row-main">
          <div><span class="day-name">${dayLbl}</span><span class="day-date-sm">${dateSm}</span></div>
          <div class="day-icon">${WeatherIcons.getSVG(d.condition, 1)}</div>
          <div class="day-rain">${d.rainChance > 0 ? `💧${d.rainChance}%` : ""}</div>
          <div class="day-low">${fmtTemp(d.min_c)}°</div>
          <div class="temp-range-track"><div class="temp-range-fill" style="left:${((d.min_c - minAll) / span) * 100}%;width:${Math.max(8, ((d.max_c - d.min_c) / span) * 100)}%"></div></div>
          <div class="day-high">${fmtTemp(d.max_c)}°</div>
        </div>
        <div class="day-expand">
          <div class="expand-grid">
            <div class="exp-item"><span>Condition</span><strong>${d.condition}</strong></div>
            <div class="exp-item"><span>Rain Total</span><strong>${Number(d.precip_mm).toFixed(1)} mm</strong></div>
            <div class="exp-item"><span>Max Wind</span><strong>${fmtSpeed(d.wind_kph)}</strong></div>
            <div class="exp-item"><span>Humidity</span><strong>${Math.round(d.humidity)}%</strong></div>
            <div class="exp-item"><span>Peak UV</span><strong>${Number(d.uv).toFixed(1)}</strong></div>
            <div class="exp-item"><span>Sunrise</span><strong>${d.sunrise}</strong></div>
          </div>
        </div>
      </div>`;
  }).join("");
  document.querySelectorAll(".day-row-main").forEach((r) => r.addEventListener("click", () => r.parentElement.classList.toggle("open")));
}

function renderMetrics(data) {
  const { current, aqi, astro } = data;
  const aqiMeta = getAqiMeta(aqi.value);
  $("aqiBadge").textContent = aqiMeta.label;
  $("aqiBadge").className = `status-pill ${aqiMeta.cls}`;
  $("aqiNumber").textContent = aqi.value != null ? aqi.value : "--";
  $("aqiArc").style.strokeDashoffset = String(195 - (aqi.value != null ? Math.min(1, aqi.value / 300) : 0) * 195);
  $("pm25").textContent = aqi.pm25 != null ? `${aqi.pm25} µg` : "--";
  $("pm10").textContent = aqi.pm10 != null ? `${aqi.pm10} µg` : "--";
  $("o3").textContent = aqi.o3 != null ? `${aqi.o3} µg` : "--";
  $("no2").textContent = aqi.no2 != null ? `${aqi.no2} µg` : "--";
  $("aqiAdvice").textContent = aqiMeta.advice;

  const uv = Number(current.uv ?? 0), uvMeta = getUvMeta(uv);
  $("uvValue").textContent = uv.toFixed(1);
  $("uvLevelBadge").textContent = uvMeta.label;
  $("uvLevelBadge").className = `status-pill ${uvMeta.cls}`;
  $("uvThumb").style.left = `${Math.min(97, Math.max(3, (uv / 12) * 100))}%`;
  $("uvAdvice").textContent = uvMeta.advice;

  $("windDirBadge").textContent = `${current.wind_dir} (${Math.round(current.wind_deg)}°)`;
  $("windSpeedVal").textContent = fmtSpeed(current.wind_kph);
  $("windGustVal").textContent = fmtSpeed(current.gust_kph);
  $("windBeaufort").textContent = getBeaufort(current.wind_kph);
  $("compassNeedle").style.transform = `rotate(${current.wind_deg}deg)`;

  $("sunriseText").textContent = astro.sunrise; $("sunsetText").textContent = astro.sunset;
  $("sunriseSvgLbl").textContent = astro.sunrise; $("sunsetSvgLbl").textContent = astro.sunset;
  const moon = WeatherIcons.moonPhaseLabel(astro.moonPhase);
  $("moonIcon").textContent = moon.icon;
  $("moonPhaseText").textContent = `${moon.label}${astro.moonIllum != null ? ` (${astro.moonIllum}%)` : ""}`;

  const srMin = parseTime12ToMinutes(astro.sunrise), ssMin = parseTime12ToMinutes(astro.sunset);
  if (srMin != null && ssMin != null && ssMin > srMin) {
    const dur = ssMin - srMin;
    $("daylightDuration").textContent = `${Math.floor(dur / 60)}h ${dur % 60}m daylight`;
    let nowMin = 12 * 60;
    try {
      const parts = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: data.location.tzId }).formatToParts(new Date());
      nowMin = (parseInt(parts.find((p) => p.type === "hour").value, 10) % 24) * 60 + parseInt(parts.find((p) => p.type === "minute").value, 10);
    } catch {}
    const t = Math.min(1, Math.max(0, (nowMin - srMin) / dur));
    const bx = (1 - t) * (1 - t) * 36 + 2 * (1 - t) * t * 150 + t * t * 264;
    const by = (1 - t) * (1 - t) * 84 + 2 * (1 - t) * t * -8 + t * t * 84;
    $("sunArcDot").setAttribute("cx", bx.toFixed(1)); $("sunArcDot").setAttribute("cy", by.toFixed(1));
    $("sunArcDot").setAttribute("fill", nowMin >= srMin && nowMin <= ssMin ? "#FFD147" : "#94a3b8");
    const arc = $("sunArcProgress"), len = arc.getTotalLength();
    arc.style.strokeDasharray = len; arc.style.strokeDashoffset = len * (1 - t);
  }

  const hum = Math.round(current.humidity);
  $("humidityVal").textContent = `${hum}%`; $("humidityBar").style.width = `${hum}%`;
  $("dewPointVal").textContent = `${fmtTemp(current.dewpoint_c)}°`;
  $("humidityStatus").textContent = hum < 30 ? "Dry" : hum <= 60 ? "Comfortable" : hum <= 75 ? "Humid" : "Sticky";
  $("humidityStatus").className = `status-pill ${hum <= 60 && hum >= 30 ? "status-good" : hum > 75 ? "status-warn" : "status-mod"}`;

  const pMb = current.pressure_mb;
  $("pressureVal").textContent = fmtPressure(pMb);
  $("pressureBar").style.width = `${Math.min(100, Math.max(0, ((pMb - 970) / 80) * 100))}%`;
  $("pressureStatus").textContent = pMb < 1005 ? "Low" : pMb > 1020 ? "High" : "Normal";
  $("pressureSub").textContent = pMb < 1005 ? "Low pressure often signals rain/clouds." : pMb > 1020 ? "High pressure favors clear skies." : "Stable standard sea-level pressure.";

  const vis = Number(current.vis_km);
  $("visibilityVal").textContent = fmtDist(vis);
  $("visibilityBar").style.width = `${Math.min(100, (vis / 16) * 100)}%`;
  $("visibilityStatus").textContent = vis >= 10 ? "Clear" : vis >= 5 ? "Moderate" : "Poor";
  $("visibilityStatus").className = `status-pill ${vis >= 10 ? "status-good" : vis >= 5 ? "status-mod" : "status-warn"}`;
  $("visibilitySub").textContent = vis >= 10 ? "Crystal-clear driving visibility." : vis >= 5 ? "Light haze present; stay alert." : "Low visibility — use fog lights.";

  const cloud = Math.round(current.cloud);
  $("cloudVal").textContent = `${cloud}%`; $("cloudBar").style.width = `${cloud}%`;
  $("cloudStatus").textContent = cloud < 20 ? "Clear Sky" : cloud < 60 ? "Partly" : "Overcast";
  $("precipVal").textContent = `${Number(current.precip_mm).toFixed(1)} mm`;
}

function renderLifestyle(data) {
  const { current, aqi } = data;
  const goodRain = current.rainChance < 30, goodTemp = current.temp_c >= 14 && current.temp_c <= 29, goodAir = aqi.value == null || aqi.value <= 100;
  const items = [
    { emoji: "🏃", title: "Running & Fitness", score: goodRain && goodTemp && goodAir ? ["Great", "status-good"] : current.rainChance > 60 || !goodAir ? ["Avoid", "status-bad"] : ["Fair", "status-mod"], desc: !goodAir ? "Air quality is rough." : goodRain ? "Good pace conditions." : "Shower risk on route." },
    { emoji: "🚗", title: "Driving Safety", score: current.vis_km >= 8 && current.rainChance < 50 ? ["Smooth", "status-good"] : current.vis_km < 3 ? ["Caution", "status-bad"] : ["Moderate", "status-mod"], desc: current.vis_km < 5 ? "Low visibility — slow down." : current.rainChance >= 50 ? "Wet roads likely." : "Clear road view." },
    { emoji: "👕", title: "Outdoor Laundry", score: current.rainChance < 20 && current.humidity < 65 ? ["Ideal", "status-good"] : current.rainChance >= 50 ? ["Indoor", "status-bad"] : ["Okay", "status-mod"], desc: current.rainChance < 20 ? "Dries fast outside." : "Dry clothes indoors." },
    { emoji: "✈️", title: "Travel & Outing", score: goodRain && current.wind_kph < 30 ? ["Optimal", "status-good"] : current.wind_kph >= 45 ? ["Windy", "status-warn"] : ["Good", "status-mod"], desc: current.wind_kph >= 35 ? "Gusty winds outside." : "Great day to explore." },
    { emoji: "🔭", title: "Stargazing", score: current.cloud < 25 && current.vis_km >= 8 ? ["Clear", "status-good"] : current.cloud > 70 ? ["Cloudy", "status-bad"] : ["Partial", "status-mod"], desc: current.cloud < 25 ? "Crisp night skies." : "Clouds block view." },
  ];
  $("lifestyleGrid").innerHTML = items.map((it) => `
    <div class="life-item">
      <div class="life-top"><span class="life-emoji">${it.emoji}</span><span class="life-rating ${it.score[1]}">${it.score[0]}</span></div>
      <div class="life-title">${it.title}</div><div class="life-desc">${it.desc}</div>
    </div>`).join("");
}

function renderAlerts(data) {
  const banner = $("alertBanner");
  let alert = data.alerts[0] || null;
  if (!alert) {
    if (data.current.temp_c >= 40) alert = { title: "Heatwave Advisory", desc: `Extreme heat (${fmtTemp(data.current.temp_c)}${fmtTempUnit()}). Avoid afternoon sun.` };
    else if (data.current.wind_kph >= 55) alert = { title: "High Wind Advisory", desc: `Strong gusts reaching ${fmtSpeed(data.current.wind_kph)}.` };
    else if (data.aqi.value != null && data.aqi.value >= 200) alert = { title: "Severe AQI Warning", desc: `US AQI is ${data.aqi.value}. Avoid outdoor exercise & wear a mask.` };
  }
  if (alert) { $("alertTitle").textContent = alert.title; $("alertDesc").textContent = alert.desc; banner.classList.remove("hidden"); }
  else banner.classList.add("hidden");
}

function startLocalClock(tzId) {
  if (state.clockTimer) clearInterval(state.clockTimer);
  const tick = () => {
    try {
      const now = new Date();
      const t = new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: tzId }).format(now);
      const d = new Intl.DateTimeFormat("en-US", { weekday: "long", day: "numeric", month: "long", timeZone: tzId }).format(now);
      $("localTime").textContent = `${t} · ${d}`;
    } catch { $("localTime").textContent = new Date().toLocaleString(); }
  };
  tick();
  state.clockTimer = setInterval(tick, 1000);
}

/* ---------------- Live Favorites Ticker ---------------- */
function renderFavoritesBar() {
  const curName = state.data?.location?.name?.toLowerCase() || "";
  $("favoritesBar").innerHTML = state.favorites.map((city) => {
    const cached = state.favTemps[city.toLowerCase()];
    const tempBadge = cached ? `<span class="pill-temp">${fmtTemp(cached.temp_c)}°</span>` : "";
    return `<button class="city-pill ${city.toLowerCase() === curName ? "active" : ""}" data-city="${city}"><span class="pill-star">★</span>${city}${tempBadge}</button>`;
  }).join("");
  document.querySelectorAll(".city-pill").forEach((b) => b.addEventListener("click", () => loadCity(b.dataset.city)));
}

async function warmFavoriteTemps() {
  await Promise.all(
    state.favorites.map(async (city) => {
      try {
        const d = await fetchWeather(city);
        state.favTemps[city.toLowerCase()] = { temp_c: d.current.temp_c };
      } catch {}
    })
  );
  renderFavoritesBar();
}

function toggleFavorite() {
  if (!state.data) return;
  const name = state.data.location.name;
  const idx = state.favorites.findIndex((f) => f.toLowerCase() === name.toLowerCase());
  if (idx >= 0) { state.favorites.splice(idx, 1); showToast(`Removed ${name} from favorites`); }
  else {
    state.favorites.unshift(name);
    if (state.favorites.length > 8) state.favorites.pop();
    state.favTemps[name.toLowerCase()] = { temp_c: state.data.current.temp_c };
    showToast(`Saved ${name} to favorites ★`, "success");
  }
  saveJSON(CONFIG.STORAGE_KEYS.FAVS, state.favorites);
  $("favoriteBtn").classList.toggle("saved", idx < 0);
  renderFavoritesBar();
}

/* ---------------- Compare Modal ---------------- */
async function renderCompareGrid() {
  const grid = $("compareGrid");
  if (!state.favorites.length) { grid.innerHTML = `<p style="color:var(--text-muted)">Add cities above to compare.</p>`; return; }
  grid.innerHTML = state.favorites.map((c) => `<div class="cmp-card" style="opacity:0.55"><div class="cmp-city">${c}</div><div class="cmp-cond">Loading...</div></div>`).join("");
  const results = await Promise.all(state.favorites.map((c) => fetchWeather(c).then((d) => ({ c, d }), () => ({ c, err: true }))));
  grid.innerHTML = results.map(({ c, d, err }) => err || !d
    ? `<div class="cmp-card"><button class="cmp-remove" data-rm="${c}">✕</button><div class="cmp-city">${c}</div><div class="cmp-cond">Failed to load</div></div>`
    : `<div class="cmp-card" data-go="${d.location.name}">
        <button class="cmp-remove" data-rm="${c}">✕</button>
        <div class="cmp-head"><div class="cmp-icon">${WeatherIcons.getSVG(d.current.condition, d.current.isDay)}</div>
          <div><div class="cmp-city">${d.location.name}</div><div class="cmp-cond">${d.current.condition}</div></div>
        </div>
        <div class="cmp-temp">${fmtTemp(d.current.temp_c)}${fmtTempUnit()}</div>
        <div class="cmp-metrics">
          <div class="cmp-m"><span>Humidity</span><strong>${Math.round(d.current.humidity)}%</strong></div>
          <div class="cmp-m"><span>Wind</span><strong>${Math.round(d.current.wind_kph)}</strong></div>
          <div class="cmp-m"><span>AQI</span><strong>${d.aqi.value ?? "--"}</strong></div>
        </div>
      </div>`).join("");

  grid.querySelectorAll(".cmp-remove").forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    state.favorites = state.favorites.filter((f) => f !== b.dataset.rm);
    saveJSON(CONFIG.STORAGE_KEYS.FAVS, state.favorites);
    renderFavoritesBar(); renderCompareGrid();
  }));
  grid.querySelectorAll(".cmp-card[data-go]").forEach((c) => c.addEventListener("click", () => { $("compareModal").classList.add("hidden"); loadCity(c.dataset.go); }));
}

/* ============================================================================
   9. CORE LOADING, SPOTLIGHT GLOW & EVENTS
   ============================================================================ */
async function loadCity(query, toast = false) {
  if (!query || !query.trim()) return;
  $("dashboard").classList.add("loading");
  $("refreshBtn").classList.add("spinning");
  try {
    const data = await fetchWeather(query.trim());
    state.lastQuery = query.trim();
    localStorage.setItem(CONFIG.STORAGE_KEYS.LAST_CITY, data.location.name);
    renderAll(data);
    if (toast) showToast(`Showing weather for ${data.location.name}`, "success");
  } catch (err) {
    showToast(err.message || "City not found!", "error");
  } finally {
    $("dashboard").classList.remove("loading");
    $("refreshBtn").classList.remove("spinning");
  }
}

function locateMe() {
  if (!navigator.geolocation) { showToast("Geolocation unavailable.", "error"); return; }
  showToast("Detecting your current location...");
  navigator.geolocation.getCurrentPosition(
    (pos) => loadCity(`${pos.coords.latitude.toFixed(4)},${pos.coords.longitude.toFixed(4)}`, true),
    () => showToast("Location permission denied.", "error"),
    { timeout: 10000 }
  );
}

function setUnit(unit) {
  state.unit = unit;
  localStorage.setItem(CONFIG.STORAGE_KEYS.UNIT, unit);
  $("unitC").classList.toggle("active", unit === "C");
  $("unitF").classList.toggle("active", unit === "F");
  if (state.data) renderAll(state.data);
}

function renderDropdown(items) {
  const dd = $("searchDropdown");
  state.searchResults = items; state.activeSuggestion = -1;
  if (!items.length) { dd.classList.add("hidden"); return; }
  dd.classList.remove("hidden");
  dd.innerHTML = items.map((x, i) => `
    <div class="search-option" role="option" data-idx="${i}">
      <div><div class="so-main">${x.name}</div><div class="so-sub">${[x.region, x.country].filter(Boolean).join(", ")}</div></div>
      <span class="so-badge">Go</span>
    </div>`).join("");
  dd.querySelectorAll(".search-option").forEach((el) => el.addEventListener("click", () => {
    const picked = state.searchResults[Number(el.dataset.idx)];
    $("cityInput").value = picked.name; dd.classList.add("hidden");
    loadCity(picked.query || picked.name);
  }));
}

function initSpotlightCards() {
  document.addEventListener("mousemove", (e) => {
    const card = e.target.closest(".spotlight-card");
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    card.style.setProperty("--my", `${e.clientY - rect.top}px`);
  });
}

function bindEvents() {
  const input = $("cityInput"), clearBtn = $("clearSearchBtn"), dd = $("searchDropdown");

  input.addEventListener("input", () => {
    const v = input.value; clearBtn.classList.toggle("hidden", !v);
    clearTimeout(state.searchTimer);
    if (v.trim().length < 2) { dd.classList.add("hidden"); return; }
    state.searchTimer = setTimeout(async () => renderDropdown(await searchCities(v.trim())), 240);
  });
  input.addEventListener("keydown", (e) => {
    const opts = dd.querySelectorAll(".search-option");
    if (e.key === "ArrowDown" && opts.length) { e.preventDefault(); state.activeSuggestion = (state.activeSuggestion + 1) % opts.length; opts.forEach((o, i) => o.classList.toggle("active", i === state.activeSuggestion)); }
    else if (e.key === "ArrowUp" && opts.length) { e.preventDefault(); state.activeSuggestion = (state.activeSuggestion - 1 + opts.length) % opts.length; opts.forEach((o, i) => o.classList.toggle("active", i === state.activeSuggestion)); }
    else if (e.key === "Enter") {
      e.preventDefault();
      if (state.activeSuggestion >= 0 && state.searchResults[state.activeSuggestion]) {
        const p = state.searchResults[state.activeSuggestion];
        input.value = p.name; dd.classList.add("hidden"); loadCity(p.query || p.name);
      } else if (input.value.trim()) { dd.classList.add("hidden"); loadCity(input.value.trim()); }
    } else if (e.key === "Escape") dd.classList.add("hidden");
  });
  clearBtn.addEventListener("click", () => { input.value = ""; clearBtn.classList.add("hidden"); dd.classList.add("hidden"); input.focus(); });
  $("searchBtn").addEventListener("click", () => { if (input.value.trim()) { dd.classList.add("hidden"); loadCity(input.value.trim()); } });
  document.addEventListener("click", (e) => { if (!$("searchWrap").contains(e.target)) dd.classList.add("hidden"); });

  // Studio Buttons
  $("brandHome").addEventListener("click", () => loadCity(CONFIG.DEFAULT_CITY));
  $("voiceSearchBtn").addEventListener("click", startVoiceSearch);
  $("speakBtn").addEventListener("click", speakBriefing);
  $("soundBtn").addEventListener("click", () => WeatherAudio.toggle());
  $("soundVolume").addEventListener("input", (e) => WeatherAudio.setVolume(e.target.value));
  $("shareBtn").addEventListener("click", exportSnapshotCard);
  $("locateBtn").addEventListener("click", locateMe);
  $("unitC").addEventListener("click", () => setUnit("C"));
  $("unitF").addEventListener("click", () => setUnit("F"));
  $("favoriteBtn").addEventListener("click", toggleFavorite);
  $("refreshBtn").addEventListener("click", () => loadCity(state.lastQuery, true));
  $("recenterMapBtn").addEventListener("click", () => WeatherMap.recenter());
  $("dismissAlertBtn").addEventListener("click", () => $("alertBanner").classList.add("hidden"));

  $("langBtn").addEventListener("click", () => {
    state.lang = state.lang === "en" ? "hi" : "en";
    localStorage.setItem(CONFIG.STORAGE_KEYS.LANG, state.lang);
    applyLanguage();
    showToast(state.lang === "hi" ? "Language: Hinglish / Hindi mode 🇮🇳" : "Language: English");
  });

  $("effectsBtn").classList.toggle("active", state.effectsEnabled);
  $("effectsBtn").addEventListener("click", () => {
    state.effectsEnabled = !state.effectsEnabled;
    localStorage.setItem(CONFIG.STORAGE_KEYS.EFFECTS, String(state.effectsEnabled));
    $("effectsBtn").classList.toggle("active", state.effectsEnabled);
    showToast(state.effectsEnabled ? "Weather effects ON ✨" : "Weather effects paused");
  });

  // Radar Scrubber
  $("radarPlayBtn").addEventListener("click", () => WeatherMap.togglePlay());
  $("radarSlider").addEventListener("input", (e) => WeatherMap.showFrame(Number(e.target.value)));

  // Tabs
  document.querySelectorAll("#chartTabs .tab-btn").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("#chartTabs .tab-btn").forEach((x) => x.classList.remove("active"));
    b.classList.add("active"); state.chartMetric = b.dataset.metric;
    if (state.data) renderHourlyChart(state.data.hourly);
  }));
  document.querySelectorAll("#mapLayerTabs .tab-btn").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("#mapLayerTabs .tab-btn").forEach((x) => x.classList.remove("active"));
    b.classList.add("active"); WeatherMap.applyLayer(b.dataset.layer);
  }));

  // Route Planner
  $("routeCheckBtn").addEventListener("click", checkRouteWeather);
  $("routeTo").addEventListener("keydown", (e) => { if (e.key === "Enter") checkRouteWeather(); });
  $("routeFrom").addEventListener("keydown", (e) => { if (e.key === "Enter") checkRouteWeather(); });

  // Compare Modal
  $("compareBtn").addEventListener("click", () => { $("compareModal").classList.remove("hidden"); renderCompareGrid(); });
  $("closeCompareBtn").addEventListener("click", () => $("compareModal").classList.add("hidden"));
  $("compareModal").addEventListener("click", (e) => { if (e.target === $("compareModal")) $("compareModal").classList.add("hidden"); });
  const addCmp = () => {
    const inp = $("compareCityInput"), v = inp.value.trim();
    if (!v) return;
    if (!state.favorites.some((f) => f.toLowerCase() === v.toLowerCase())) {
      state.favorites.push(v); saveJSON(CONFIG.STORAGE_KEYS.FAVS, state.favorites); renderFavoritesBar();
    }
    inp.value = ""; renderCompareGrid();
  };
  $("compareAddBtn").addEventListener("click", addCmp);
  $("compareCityInput").addEventListener("keydown", (e) => { if (e.key === "Enter") addCmp(); });

  // Resize redraw
  let rt = null;
  window.addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(() => { if (state.data) renderHourlyChart(state.data.hourly); }, 150);
  });

  // Global Shortcuts
  document.addEventListener("keydown", (e) => {
    const inInput = ["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName);
    if (e.key === "Escape") { $("compareModal").classList.add("hidden"); dd.classList.add("hidden"); }
    if (inInput) return;
    if (e.key === "/") { e.preventDefault(); input.focus(); }
    else if (e.key.toLowerCase() === "u") { setUnit(state.unit === "C" ? "F" : "C"); }
    else if (e.key.toLowerCase() === "r") { loadCity(state.lastQuery, true); }
    else if (e.key.toLowerCase() === "l") { locateMe(); }
    else if (e.key.toLowerCase() === "m") { WeatherAudio.toggle(); }
    else if (e.key.toLowerCase() === "s") { exportSnapshotCard(); }
  });
}

/* ---------------- Bootstrap ---------------- */
function init() {
  $("unitC").classList.toggle("active", state.unit === "C");
  $("unitF").classList.toggle("active", state.unit === "F");
  initSpotlightCards();
  WeatherFX.init();
  WeatherMap.init();
  bindEvents();
  applyLanguage();
  renderFavoritesBar();
  loadCity(state.lastQuery).then(() => warmFavoriteTemps());

  // Auto-refresh every 10 minutes
  setInterval(() => { if (!document.hidden && state.lastQuery) loadCity(state.lastQuery); }, 600000);
}

document.addEventListener("DOMContentLoaded", init);
