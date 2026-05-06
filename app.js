/* ============================================================
   SKYVAULT — Weather App JavaScript
   Author: Claude / Anthropic

   HOW TO USE:
   1. Get a free API key at https://openweathermap.org/api
   2. Replace 'YOUR_API_KEY_HERE' below with your actual key.
   3. Open index.html in a browser.

   NOTE: The app includes a DEMO MODE (mock data) that works
   without an API key, so you can preview the UI immediately.
   Set DEMO_MODE = false to use the real OpenWeatherMap API.
   ============================================================ */

'use strict';

/* ---------- Configuration ---------- */
const CONFIG = {
  API_KEY: 'YOUR_API_KEY_HERE',  // Replace with your OpenWeatherMap API key
  BASE_URL: 'https://api.openweathermap.org/data/2.5/weather',
  DEMO_MODE: true,               // Set to false when you have a real API key
};

/* ---------- Demo Data (used when DEMO_MODE = true) ---------- */
const DEMO_DB = {
  london:    { name:'London',    country:'GB', tempC:14, feelsC:12, condition:'Clouds',       desc:'overcast clouds', humidity:78, windKph:22, visKm:10 },
  paris:     { name:'Paris',     country:'FR', tempC:18, feelsC:17, condition:'Clear',        desc:'clear sky',       humidity:55, windKph:14, visKm:10 },
  dubai:     { name:'Dubai',     country:'AE', tempC:38, feelsC:42, condition:'Clear',        desc:'sunny and hot',   humidity:28, windKph:18, visKm:10 },
  tokyo:     { name:'Tokyo',     country:'JP', tempC:22, feelsC:23, condition:'Rain',         desc:'light rain',      humidity:82, windKph:19, visKm:8  },
  newyork:   { name:'New York',  country:'US', tempC:16, feelsC:14, condition:'Clouds',       desc:'partly cloudy',   humidity:65, windKph:25, visKm:10 },
  peshawar:  { name:'Peshawar',  country:'PK', tempC:32, feelsC:35, condition:'Clear',        desc:'sunny',           humidity:30, windKph:12, visKm:10 },
  karachi:   { name:'Karachi',   country:'PK', tempC:34, feelsC:38, condition:'Clear',        desc:'hot and sunny',   humidity:50, windKph:20, visKm:10 },
  islamabad: { name:'Islamabad', country:'PK', tempC:28, feelsC:30, condition:'Clouds',       desc:'partly cloudy',   humidity:45, windKph:15, visKm:10 },
  sydney:    { name:'Sydney',    country:'AU', tempC:21, feelsC:20, condition:'Clear',        desc:'clear sky',       humidity:62, windKph:17, visKm:10 },
  berlin:    { name:'Berlin',    country:'DE', tempC:10, feelsC:7,  condition:'Rain',         desc:'moderate rain',   humidity:88, windKph:30, visKm:6  },
  moscow:    { name:'Moscow',    country:'RU', tempC:-3, feelsC:-8, condition:'Snow',         desc:'light snow',      humidity:92, windKph:14, visKm:5  },
  mumbai:    { name:'Mumbai',    country:'IN', tempC:31, feelsC:36, condition:'Thunderstorm', desc:'thunderstorm',    humidity:85, windKph:25, visKm:4  },
};

/* ---------- Condition → Emoji Icon Map ---------- */
const CONDITION_ICONS = {
  clear:        '☀️',
  clouds:       '☁️',
  rain:         '🌧️',
  drizzle:      '🌦️',
  thunderstorm: '⛈️',
  snow:         '❄️',
  mist:         '🌫️',
  smoke:        '🌫️',
  haze:         '🌁',
  dust:         '🌫️',
  fog:          '🌫️',
  sand:         '🌫️',
  tornado:      '🌪️',
};

/* ---------- DOM References ---------- */
const DOM = {
  cityInput:     document.getElementById('city-input'),
  searchBtn:     document.getElementById('search-btn'),
  locationBtn:   document.getElementById('location-btn'),
  errorMsg:      document.getElementById('error-msg'),
  loader:        document.getElementById('loader'),
  weatherCard:   document.getElementById('weather-card'),
  cityName:      document.getElementById('city-name'),
  dateDisplay:   document.getElementById('date-display'),
  temperature:   document.getElementById('temperature'),
  weatherIcon:   document.getElementById('weather-icon'),
  conditionText: document.getElementById('condition-text'),
  humidity:      document.getElementById('humidity'),
  windSpeed:     document.getElementById('wind-speed'),
  feelsLike:     document.getElementById('feels-like'),
  visibility:    document.getElementById('visibility'),
  unitBtns:      document.querySelectorAll('.unit-btn'),
};

/* ---------- Application State ---------- */
const state = {
  tempC: null,       // Current temperature in Celsius
  feelsC: null,      // Feels-like temperature in Celsius
  unit: 'C',         // Active unit: 'C' or 'F'
};

/* ============================================================
   UTILITY FUNCTIONS
   ============================================================ */

/** Convert Celsius to Fahrenheit */
function toFahrenheit(c) {
  return Math.round(c * 9 / 5 + 32);
}

/** Convert m/s (API) to km/h */
function msToKph(ms) {
  return Math.round(ms * 3.6);
}

/** Convert metres (API) to km */
function mToKm(m) {
  return (m / 1000).toFixed(1);
}

/** Return today's date formatted nicely */
function formatDate() {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
  });
}

/** Apply a weather theme class to <body> */
function applyTheme(condition) {
  // Remove any existing theme-* class
  document.body.className = document.body.className
    .split(' ')
    .filter(c => !c.startsWith('theme-'))
    .join(' ');
  document.body.classList.add('theme-' + condition.toLowerCase());
}

/** Show an error message that auto-clears after 3 s */
function showError(msg) {
  DOM.errorMsg.textContent = msg;
  DOM.loader.style.display = 'none';
  setTimeout(() => { DOM.errorMsg.textContent = ''; }, 3500);
}

/** Toggle loading indicator visibility */
function setLoading(visible) {
  DOM.loader.style.display = visible ? 'block' : 'none';
  if (visible) DOM.weatherCard.style.display = 'none';
}

/* ============================================================
   RENDER FUNCTIONS
   ============================================================ */

/** Re-render temperature and feels-like based on active unit */
function renderTemperature() {
  if (state.tempC === null) return;

  const displayTemp   = state.unit === 'C' ? state.tempC   : toFahrenheit(state.tempC);
  const displayFeels  = state.unit === 'C' ? state.feelsC  : toFahrenheit(state.feelsC);
  const unitLabel     = state.unit === 'C' ? '°C' : '°F';

  DOM.temperature.textContent = displayTemp + '°';
  DOM.feelsLike.innerHTML     = `${displayFeels}<span class="stat-unit"> ${unitLabel}</span>`;
}

/**
 * Populate and show the weather card with the given data object.
 * @param {Object} data - Normalised weather data
 * @param {string} data.name        - City name
 * @param {string} data.country     - Country code
 * @param {number} data.tempC       - Temperature in Celsius
 * @param {number} data.feelsC      - Feels-like in Celsius
 * @param {string} data.condition   - Main condition string (e.g. "Rain")
 * @param {string} data.desc        - Detailed description
 * @param {number} data.humidity    - Humidity %
 * @param {number} data.windKph     - Wind speed in km/h
 * @param {number} data.visKm       - Visibility in km
 */
function renderWeather(data) {
  // Store raw Celsius values in state
  state.tempC  = data.tempC;
  state.feelsC = data.feelsC;

  // Condition key (lowercase, no spaces) for icon lookup
  const condKey = data.condition.toLowerCase().replace(/\s+/g, '');
  const icon    = CONDITION_ICONS[condKey] || '🌡️';

  // Populate card fields
  DOM.cityName.textContent     = `${data.name}, ${data.country}`;
  DOM.dateDisplay.textContent  = formatDate();
  DOM.weatherIcon.textContent  = icon;
  DOM.conditionText.textContent = data.desc.charAt(0).toUpperCase() + data.desc.slice(1);
  DOM.humidity.innerHTML       = `${data.humidity}<span class="stat-unit">%</span>`;
  DOM.windSpeed.innerHTML      = `${data.windKph}<span class="stat-unit"> km/h</span>`;
  DOM.visibility.innerHTML     = `${data.visKm}<span class="stat-unit"> km</span>`;

  // Render temperature using current unit preference
  renderTemperature();

  // Apply atmospheric theme
  applyTheme(data.condition);

  // Show the card
  setLoading(false);
  DOM.weatherCard.style.display = 'block';
}

/* ============================================================
   DATA FETCHING
   ============================================================ */

/**
 * Fetch live weather data from OpenWeatherMap API.
 * Returns a normalised data object or throws on error.
 */
async function fetchLiveWeather(city) {
  const url = `${CONFIG.BASE_URL}?q=${encodeURIComponent(city)}&appid=${CONFIG.API_KEY}&units=metric`;

  const response = await fetch(url);

  if (!response.ok) {
    if (response.status === 404) throw new Error(`City "${city}" not found. Please check the spelling.`);
    if (response.status === 401) throw new Error('Invalid API key. Please update CONFIG.API_KEY in app.js.');
    throw new Error(`API error (${response.status}). Please try again.`);
  }

  const json = await response.json();

  // Normalise the raw API response into our internal format
  return {
    name:      json.name,
    country:   json.sys.country,
    tempC:     Math.round(json.main.temp),
    feelsC:    Math.round(json.main.feels_like),
    condition: json.weather[0].main,
    desc:      json.weather[0].description,
    humidity:  json.main.humidity,
    windKph:   msToKph(json.wind.speed),
    visKm:     mToKm(json.visibility),
  };
}

/**
 * Return demo data for a given city name.
 * Falls back to randomly-generated plausible data for unknown cities.
 */
function fetchDemoWeather(city) {
  const key  = city.toLowerCase().replace(/\s+/g, '');
  const demo = DEMO_DB[key];
  if (demo) return demo;

  // Generate believable random data for unknown cities
  const conditions = ['Clear', 'Clouds', 'Rain', 'Drizzle'];
  const descs = ['partly cloudy', 'light breeze', 'overcast', 'clear sky'];
  const i = Math.floor(Math.random() * conditions.length);

  return {
    name:      city.charAt(0).toUpperCase() + city.slice(1),
    country:   'XX',
    tempC:     Math.round(10 + Math.random() * 25),
    feelsC:    Math.round(8  + Math.random() * 25),
    condition: conditions[i],
    desc:      descs[i],
    humidity:  Math.round(45 + Math.random() * 40),
    windKph:   Math.round(8  + Math.random() * 30),
    visKm:     (7 + Math.random() * 3).toFixed(1),
  };
}

/**
 * Fetch live weather by coordinates (for geolocation).
 */
async function fetchLiveWeatherByCoords(lat, lon) {
  const url = `${CONFIG.BASE_URL}?lat=${lat}&lon=${lon}&appid=${CONFIG.API_KEY}&units=metric`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Location weather error (${response.status}).`);
  const json = await response.json();
  return {
    name:      json.name,
    country:   json.sys.country,
    tempC:     Math.round(json.main.temp),
    feelsC:    Math.round(json.main.feels_like),
    condition: json.weather[0].main,
    desc:      json.weather[0].description,
    humidity:  json.main.humidity,
    windKph:   msToKph(json.wind.speed),
    visKm:     mToKm(json.visibility),
  };
}

/* ============================================================
   MAIN SEARCH HANDLER
   ============================================================ */

async function searchCity(city) {
  if (!city.trim()) {
    showError('Please enter a city name.');
    return;
  }

  // Clear previous error and show loader
  DOM.errorMsg.textContent = '';
  setLoading(true);

  try {
    let data;

    if (CONFIG.DEMO_MODE) {
      // Simulate a short network delay in demo mode
      await new Promise(res => setTimeout(res, 800));
      data = fetchDemoWeather(city);
    } else {
      data = await fetchLiveWeather(city);
    }

    renderWeather(data);

  } catch (err) {
    showError(err.message || 'Something went wrong. Please try again.');
  }
}

/* ============================================================
   GEOLOCATION
   ============================================================ */

async function searchByLocation() {
  if (!navigator.geolocation) {
    showError('Geolocation is not supported by your browser.');
    return;
  }

  DOM.errorMsg.textContent = '';
  setLoading(true);

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const { latitude, longitude } = position.coords;
      try {
        let data;
        if (CONFIG.DEMO_MODE) {
          // In demo mode, just show London as a stand-in for "current location"
          await new Promise(res => setTimeout(res, 800));
          data = fetchDemoWeather('london');
          data.name = 'Your Location (demo)';
        } else {
          data = await fetchLiveWeatherByCoords(latitude, longitude);
        }
        renderWeather(data);
      } catch (err) {
        showError(err.message || 'Could not fetch weather for your location.');
      }
    },
    (err) => {
      if (err.code === err.PERMISSION_DENIED) {
        showError('Location access denied. Please allow location permissions.');
      } else {
        showError('Could not determine your location. Please try a manual search.');
      }
      setLoading(false);
    }
  );
}

/* ============================================================
   EVENT LISTENERS
   ============================================================ */

// Search button click
DOM.searchBtn.addEventListener('click', () => {
  searchCity(DOM.cityInput.value.trim());
});

// Enter key in input
DOM.cityInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    searchCity(DOM.cityInput.value.trim());
  }
});

// Geolocation button
DOM.locationBtn.addEventListener('click', searchByLocation);

// Unit toggle buttons (°C / °F)
DOM.unitBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    // Update active class
    DOM.unitBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    // Update state and re-render temperature
    state.unit = btn.dataset.unit;
    renderTemperature();
  });
});

/* ============================================================
   INITIAL LOAD — show a default city on startup
   ============================================================ */
searchCity('London');
