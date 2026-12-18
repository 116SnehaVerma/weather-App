/**
 * SkyPulse — Animated SVG Weather Icons & Helpers
 * Pure scalable inline SVGs so icons stay razor-sharp on any desktop/retina display
 * with zero missing-image errors.
 */

const WeatherIcons = (() => {
  // Normalize any condition string or WMO code into one of our icon keys
  function resolveIconKey(conditionText = "", isDay = 1) {
    const t = String(conditionText).toLowerCase();

    if (t.includes("thunder") || t.includes("lightning") || t.includes("storm")) {
      return isDay ? "thunder" : "thunder-night";
    }
    if (t.includes("blizzard") || t.includes("heavy snow")) {
      return "snow-heavy";
    }
    if (t.includes("sleet") || t.includes("ice pellet") || t.includes("freezing rain") || t.includes("freezing drizzle")) {
      return "sleet";
    }
    if (t.includes("snow") || t.includes("flurr")) {
      return "snow";
    }
    if (t.includes("heavy rain") || t.includes("torrential") || t.includes("violent rain")) {
      return "rain-heavy";
    }
    if (t.includes("drizzle") || t.includes("light rain") || t.includes("patchy rain")) {
      return "drizzle";
    }
    if (t.includes("rain") || t.includes("shower")) {
      return isDay ? "rain" : "rain-night";
    }
    if (t.includes("fog") || t.includes("mist") || t.includes("haze") || t.includes("smoke") || t.includes("dust")) {
      return "mist";
    }
    if (t.includes("overcast")) {
      return "overcast";
    }
    if (t.includes("partly") || t.includes("scattered") || t.includes("broken")) {
      return isDay ? "partly-cloudy-day" : "partly-cloudy-night";
    }
    if (t.includes("cloud")) {
      return "cloudy";
    }
    if (t.includes("wind") || t.includes("breez") || t.includes("gale")) {
      return "windy";
    }
    return isDay ? "clear-day" : "clear-night";
  }

  // Determine the atmospheric theme class applied to <body>
  function resolveTheme(conditionText = "", isDay = 1) {
    const key = resolveIconKey(conditionText, isDay);
    if (key.includes("thunder")) return "theme-storm";
    if (key.includes("rain") || key === "drizzle" || key === "sleet") {
      return isDay ? "theme-rain" : "theme-rain-night";
    }
    if (key.includes("snow")) return isDay ? "theme-snow" : "theme-snow-night";
    if (key === "mist") return isDay ? "theme-mist" : "theme-mist-night";
    if (key === "overcast" || key === "cloudy") {
      return isDay ? "theme-cloudy" : "theme-cloudy-night";
    }
    if (key === "partly-cloudy-day") return "theme-partly-day";
    if (key === "partly-cloudy-night") return "theme-night";
    if (key === "clear-night") return "theme-night";
    return "theme-clear-day";
  }

  // Canvas particle mode for ambient background effects
  function resolveEffect(conditionText = "", isDay = 1) {
    const key = resolveIconKey(conditionText, isDay);
    if (key.includes("thunder")) return "storm";
    if (key === "rain-heavy") return "rain-heavy";
    if (key.includes("rain") || key === "drizzle" || key === "sleet") return "rain";
    if (key.includes("snow")) return "snow";
    if (key === "mist") return "mist";
    if (key === "clear-night" || key === "partly-cloudy-night") return "stars";
    if (key === "clear-day") return "sun";
    return "clouds";
  }

  // SVG generator returning animated markup for the requested key
  function getSVG(conditionText = "", isDay = 1, className = "") {
    const key = resolveIconKey(conditionText, isDay);
    const uid = Math.random().toString(36).slice(2, 7);

    const sunCore = (cx, cy, r) => `
      <defs>
        <radialGradient id="sunG-${uid}" cx="35%" cy="35%" r="70%">
          <stop offset="0%" stop-color="#FFF6B8"/>
          <stop offset="50%" stop-color="#FFD147"/>
          <stop offset="100%" stop-color="#FF9500"/>
        </radialGradient>
        <filter id="sunGlow-${uid}" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <g class="svg-sun-rays" style="transform-origin:${cx}px ${cy}px">
        ${Array.from({ length: 8 }, (_, i) => {
          const angle = i * 45;
          return `<line x1="${cx}" y1="${cy - r - 11}" x2="${cx}" y2="${cy - r - 4}"
            stroke="#FFD452" stroke-width="4" stroke-linecap="round"
            transform="rotate(${angle} ${cx} ${cy})" />`;
        }).join("")}
      </g>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#sunG-${uid})" filter="url(#sunGlow-${uid})" class="svg-sun-pulse"/>
    `;

    const moonCore = (cx = 50, cy = 48) => `
      <defs>
        <linearGradient id="moonG-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="55%" stop-color="#DCE9FF"/>
          <stop offset="100%" stop-color="#9BB8F0"/>
        </linearGradient>
        <filter id="moonGlow-${uid}" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <g class="svg-float">
        <path d="M${cx + 6} ${cy - 22} A24 24 0 1 0 ${cx + 22} ${cy + 14} A18 18 0 1 1 ${cx + 6} ${cy - 22} Z"
              fill="url(#moonG-${uid})" filter="url(#moonGlow-${uid})"/>
        <circle cx="${cx + 22}" cy="${cy - 14}" r="2.2" fill="#FFF6C4" class="svg-twinkle"/>
        <circle cx="${cx - 24}" cy="${cy - 10}" r="1.6" fill="#DCE9FF" class="svg-twinkle-delay"/>
        <circle cx="${cx + 16}" cy="${cy - 25}" r="1.4" fill="#FFFFFF" class="svg-twinkle"/>
      </g>
    `;

    const cloudShape = (yOffset = 0, dark = false) => `
      <defs>
        <linearGradient id="clG-${uid}-${dark ? "d" : "l"}" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="${dark ? "#C8D6EA" : "#FFFFFF"}"/>
          <stop offset="100%" stop-color="${dark ? "#6B7FA1" : "#D6E4F7"}"/>
        </linearGradient>
      </defs>
      <path d="M26 ${68 + yOffset}h48a14 14 0 0 0 2-27.8 20 20 0 0 0-38.4-4.2A15 15 0 0 0 26 ${68 + yOffset}z"
            fill="url(#clG-${uid}-${dark ? "d" : "l"})" />
    `;

    const rainDrops = (count = 3, heavy = false) => {
      const xs = count === 4 ? [31, 43, 55, 67] : count === 2 ? [40, 58] : [35, 50, 65];
      return xs.map((x, idx) => `
        <line x1="${x}" y1="73" x2="${x - 4}" y2="${heavy ? 88 : 83}"
              stroke="#5CC8FF" stroke-width="${heavy ? 3.8 : 3.2}" stroke-linecap="round"
              class="svg-rain-drop" style="animation-delay:${idx * 0.22}s"/>
      `).join("");
    };

    const snowFlakes = (heavy = false) => {
      const pts = heavy ? [[31, 77], [43, 84], [55, 76], [66, 83], [49, 91]] : [[35, 78], [50, 84], [65, 78]];
      return pts.map(([x, y], idx) => `
        <circle cx="${x}" cy="${y}" r="${heavy ? 3.2 : 3.4}" fill="#F0F8FF"
                class="svg-snow-flake" style="animation-delay:${idx * 0.28}s"/>
      `).join("");
    };

    let inner = "";
    switch (key) {
      case "clear-day":
        inner = sunCore(50, 50, 21);
        break;
      case "clear-night":
        inner = moonCore(48, 50);
        break;
      case "partly-cloudy-day":
        inner = `
          <g class="svg-sun-peek">${sunCore(62, 34, 14)}</g>
          <g class="svg-cloud-drift">${cloudShape(4, false)}</g>
        `;
        break;
      case "partly-cloudy-night":
        inner = `
          <g transform="translate(18,-10) scale(0.75)">${moonCore(50, 48)}</g>
          <g class="svg-cloud-drift">${cloudShape(5, true)}</g>
        `;
        break;
      case "cloudy":
        inner = `
          <g class="svg-cloud-drift-slow" transform="translate(-8,-10) scale(0.78)" opacity="0.72">${cloudShape(0, true)}</g>
          <g class="svg-cloud-drift">${cloudShape(5, false)}</g>
        `;
        break;
      case "overcast":
        inner = `
          <g class="svg-cloud-drift-slow" transform="translate(10,-12) scale(0.8)" opacity="0.78">${cloudShape(0, true)}</g>
          <g class="svg-cloud-drift">${cloudShape(6, true)}</g>
        `;
        break;
      case "drizzle":
        inner = `
          <g class="svg-cloud-drift">${cloudShape(-4, false)}</g>
          ${rainDrops(2, false)}
        `;
        break;
      case "rain":
        inner = `
          <g class="svg-cloud-drift">${cloudShape(-5, true)}</g>
          ${rainDrops(3, false)}
        `;
        break;
      case "rain-night":
        inner = `
          <g transform="translate(20,-14) scale(0.62)" opacity="0.9">${moonCore(50, 48)}</g>
          <g class="svg-cloud-drift">${cloudShape(-4, true)}</g>
          ${rainDrops(3, false)}
        `;
        break;
      case "rain-heavy":
        inner = `
          <g class="svg-cloud-drift">${cloudShape(-6, true)}</g>
          ${rainDrops(4, true)}
        `;
        break;
      case "thunder":
      case "thunder-night":
        inner = `
          <g class="svg-cloud-drift">${cloudShape(-6, true)}</g>
          <polygon points="52,61 42,78 50,78 46,93 62,72 53,72 58,61"
                   fill="#FFE052" stroke="#FFAE00" stroke-width="1" stroke-linejoin="round"
                   class="svg-lightning"/>
          <line x1="33" y1="73" x2="29" y2="85" stroke="#5CC8FF" stroke-width="3" stroke-linecap="round" class="svg-rain-drop"/>
          <line x1="68" y1="73" x2="64" y2="85" stroke="#5CC8FF" stroke-width="3" stroke-linecap="round" class="svg-rain-drop" style="animation-delay:0.3s"/>
        `;
        break;
      case "snow":
        inner = `
          <g class="svg-cloud-drift">${cloudShape(-5, false)}</g>
          ${snowFlakes(false)}
        `;
        break;
      case "snow-heavy":
        inner = `
          <g class="svg-cloud-drift">${cloudShape(-6, true)}</g>
          ${snowFlakes(true)}
        `;
        break;
      case "sleet":
        inner = `
          <g class="svg-cloud-drift">${cloudShape(-5, true)}</g>
          <line x1="36" y1="73" x2="32" y2="84" stroke="#5CC8FF" stroke-width="3" stroke-linecap="round" class="svg-rain-drop"/>
          <circle cx="51" cy="79" r="3.2" fill="#F0F8FF" class="svg-snow-flake"/>
          <line x1="65" y1="73" x2="61" y2="84" stroke="#5CC8FF" stroke-width="3" stroke-linecap="round" class="svg-rain-drop" style="animation-delay:0.25s"/>
        `;
        break;
      case "mist":
        inner = `
          <g class="svg-cloud-drift" opacity="0.88">${cloudShape(-10, false)}</g>
          <line x1="20" y1="68" x2="80" y2="68" stroke="rgba(255,255,255,0.85)" stroke-width="4.5" stroke-linecap="round" class="svg-mist-1"/>
          <line x1="26" y1="78" x2="74" y2="78" stroke="rgba(220,235,255,0.72)" stroke-width="4.5" stroke-linecap="round" class="svg-mist-2"/>
          <line x1="18" y1="88" x2="68" y2="88" stroke="rgba(200,222,250,0.55)" stroke-width="4.5" stroke-linecap="round" class="svg-mist-1"/>
        `;
        break;
      case "windy":
        inner = `
          <path d="M16 42h44a8 8 0 1 0-8-8" fill="none" stroke="#E2F1FF" stroke-width="5" stroke-linecap="round" class="svg-mist-1"/>
          <path d="M12 56h62a9 9 0 1 1-9 9" fill="none" stroke="#9BD0FF" stroke-width="5" stroke-linecap="round" class="svg-mist-2"/>
          <path d="M22 70h30a6 6 0 1 1-6 6" fill="none" stroke="rgba(255,255,255,0.7)" stroke-width="4.5" stroke-linecap="round" class="svg-mist-1"/>
        `;
        break;
      default:
        inner = sunCore(50, 50, 21);
    }

    return `<svg class="w-svg ${className}" viewBox="0 0 100 100" aria-hidden="true" role="img">${inner}</svg>`;
  }

  // Convert WMO weather codes (from Open-Meteo fallback) to readable text
  function wmoToText(code) {
    const map = {
      0: "Clear sky",
      1: "Mainly clear",
      2: "Partly cloudy",
      3: "Overcast",
      45: "Fog",
      48: "Depositing rime fog",
      51: "Light drizzle",
      53: "Moderate drizzle",
      55: "Dense drizzle",
      56: "Freezing drizzle",
      57: "Dense freezing drizzle",
      61: "Light rain",
      63: "Moderate rain",
      65: "Heavy rain",
      66: "Freezing rain",
      67: "Heavy freezing rain",
      71: "Light snow",
      73: "Moderate snow",
      75: "Heavy snow",
      77: "Snow grains",
      80: "Light rain showers",
      81: "Moderate rain showers",
      82: "Violent rain showers",
      85: "Light snow showers",
      86: "Heavy snow showers",
      95: "Thunderstorm",
      96: "Thunderstorm with light hail",
      99: "Thunderstorm with heavy hail",
    };
    return map[code] || "Partly cloudy";
  }

  // Simple moon phase emoji/glyph + name
  function moonPhaseLabel(phaseName = "") {
    const p = phaseName.toLowerCase();
    if (p.includes("new")) return { icon: "🌑", label: "New Moon" };
    if (p.includes("waxing crescent")) return { icon: "🌒", label: "Waxing Crescent" };
    if (p.includes("first quarter")) return { icon: "🌓", label: "First Quarter" };
    if (p.includes("waxing gibbous")) return { icon: "🌔", label: "Waxing Gibbous" };
    if (p.includes("full")) return { icon: "🌕", label: "Full Moon" };
    if (p.includes("waning gibbous")) return { icon: "🌖", label: "Waning Gibbous" };
    if (p.includes("last quarter") || p.includes("third")) return { icon: "🌗", label: "Last Quarter" };
    if (p.includes("waning crescent")) return { icon: "🌘", label: "Waning Crescent" };
    return { icon: "🌙", label: phaseName || "Lunar Phase" };
  }

  return {
    resolveIconKey,
    resolveTheme,
    resolveEffect,
    getSVG,
    wmoToText,
    moonPhaseLabel,
  };
})();
