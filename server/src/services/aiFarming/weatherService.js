const db = require('../../config/db');
const env = require('../../config/env');
const { normalizeLang, pickLocalized, safeJsonParse, getDisclaimer } = require('./localization');

async function resolveFarmCoordinates(user, queryLat, queryLng, queryDistrictId) {
  if (queryLat !== undefined && queryLng !== undefined && queryLat !== '' && queryLng !== '') {
    return {
      latitude: Number(queryLat),
      longitude: Number(queryLng),
      districtId: queryDistrictId ? Number(queryDistrictId) : null,
      source: 'REQUEST_GPS',
    };
  }

  if (user?.farmer_id) {
    const [farms] = await db.query(
      `SELECT farm_id, farm_name, latitude, longitude, district_id
       FROM farmer_farm_details_t
       WHERE farmer_id = ? AND is_active = 1
       ORDER BY is_primary DESC, farm_id DESC LIMIT 1`,
      [user.farmer_id]
    );
    if (farms[0]?.latitude && farms[0]?.longitude) {
      return {
        latitude: Number(farms[0].latitude),
        longitude: Number(farms[0].longitude),
        districtId: farms[0].district_id,
        label: farms[0].farm_name,
        source: 'REGISTERED_FARM_GPS',
      };
    }

    const [fpRows] = await db.query(
      `SELECT fp.latitude, fp.longitude, fp.district_id, d.center_lat, d.center_lng, d.district_name_en, d.district_name_te
       FROM farmer_profile_t fp
       JOIN mst_district d ON fp.district_id = d.district_id
       WHERE fp.farmer_id = ?`,
      [user.farmer_id]
    );
    if (fpRows[0]) {
      const lat = fpRows[0].latitude || fpRows[0].center_lat;
      const lng = fpRows[0].longitude || fpRows[0].center_lng;
      return {
        latitude: Number(lat),
        longitude: Number(lng),
        districtId: fpRows[0].district_id,
        label: fpRows[0].district_name_en,
        source: fpRows[0].latitude ? 'FARMER_PROFILE_GPS' : 'DISTRICT_CENTER',
      };
    }
  }

  const targetDistrictId = queryDistrictId ? Number(queryDistrictId) : 1;
  const [dRows] = await db.query(
    `SELECT district_id, district_name_en, center_lat, center_lng FROM mst_district WHERE district_id = ?`,
    [targetDistrictId]
  );
  const d = dRows[0] || { district_id: 1, district_name_en: 'Guntur', center_lat: 16.3067, center_lng: 80.4365 };
  return {
    latitude: Number(d.center_lat),
    longitude: Number(d.center_lng),
    districtId: d.district_id,
    label: d.district_name_en,
    source: 'DISTRICT_CENTER',
  };
}

async function fetchLiveWeather(lat, lng) {
  if (env.aiFarming.openWeatherApiKey) {
    const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lng}&units=metric&appid=${encodeURIComponent(
      env.aiFarming.openWeatherApiKey
    )}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error(`OpenWeather HTTP ${res.status}`);
      const data = await res.json();
      const first = data.list?.[0] || {};
      const next24Rain = (data.list || []).slice(0, 8).reduce((acc, item) => acc + (item.rain?.['3h'] || 0), 0);
      const dailyMap = new Map();
      for (const item of data.list || []) {
        const day = (item.dt_txt || '').slice(0, 10);
        if (!day) continue;
        const cur = dailyMap.get(day) || { date: day, tempMaxC: -99, tempMinC: 99, rainMm: 0, windMaxKmh: 0 };
        cur.tempMaxC = Math.max(cur.tempMaxC, Number(item.main?.temp_max ?? item.main?.temp ?? 0));
        cur.tempMinC = Math.min(cur.tempMinC, Number(item.main?.temp_min ?? item.main?.temp ?? 0));
        cur.rainMm += Number(item.rain?.['3h'] || 0);
        cur.windMaxKmh = Math.max(cur.windMaxKmh, Number(item.wind?.speed || 0) * 3.6);
        dailyMap.set(day, cur);
      }
      return {
        provider: 'OpenWeatherMap',
        current: {
          temperatureC: Number(first.main?.temp ?? 0),
          humidityPct: Number(first.main?.humidity ?? 0),
          windSpeedKmh: Number(((first.wind?.speed ?? 0) * 3.6).toFixed(1)),
          rainfallMm24h: Number(next24Rain.toFixed(1)),
          condition: first.weather?.[0]?.description || 'clear',
          observedAt: first.dt_txt || new Date().toISOString(),
        },
        weeklyForecast: Array.from(dailyMap.values()).slice(0, 7).map((d) => ({
          ...d,
          tempMaxC: Number(d.tempMaxC.toFixed(1)),
          tempMinC: Number(d.tempMinC.toFixed(1)),
          rainMm: Number(d.rainMm.toFixed(1)),
          windMaxKmh: Number(d.windMaxKmh.toFixed(1)),
        })),
      };
    } finally {
      clearTimeout(timer);
    }
  }

  const baseUrl = env.aiFarming.weatherApiUrl || 'https://api.open-meteo.com/v1/forecast';
  const url = `${baseUrl}?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,rain,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,relative_humidity_2m_mean&timezone=Asia%2FKolkata&forecast_days=7`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
    const data = await res.json();
    const c = data.current || {};
    const d = data.daily || {};
    const weeklyForecast = (d.time || []).map((date, idx) => ({
      date,
      tempMaxC: Number(d.temperature_2m_max?.[idx] ?? 0),
      tempMinC: Number(d.temperature_2m_min?.[idx] ?? 0),
      rainMm: Number(d.precipitation_sum?.[idx] ?? 0),
      windMaxKmh: Number(d.wind_speed_10m_max?.[idx] ?? 0),
      humidityMeanPct: Number(d.relative_humidity_2m_mean?.[idx] ?? c.relative_humidity_2m ?? 0),
    }));
    const rain24h = Number(d.precipitation_sum?.[0] ?? c.rain ?? 0);

    return {
      provider: 'Open-Meteo',
      current: {
        temperatureC: Number(c.temperature_2m ?? 0),
        humidityPct: Number(c.relative_humidity_2m ?? 0),
        windSpeedKmh: Number(c.wind_speed_10m ?? 0),
        rainfallMm24h: rain24h,
        weatherCode: c.weather_code ?? null,
        observedAt: c.time || new Date().toISOString(),
      },
      weeklyForecast,
    };
  } finally {
    clearTimeout(timer);
  }
}

function evaluateRiskPredictions(weatherData, rules, lang = 'te') {
  const l = normalizeLang(lang);
  const current = weatherData.current;
  const maxDayRain = Math.max(
    current.rainfallMm24h || 0,
    ...(weatherData.weeklyForecast || []).slice(0, 3).map((d) => d.rainMm || 0)
  );
  const maxDayTemp = Math.max(
    current.temperatureC || 0,
    ...(weatherData.weeklyForecast || []).slice(0, 3).map((d) => d.tempMaxC || 0)
  );
  const maxDayWind = Math.max(
    current.windSpeedKmh || 0,
    ...(weatherData.weeklyForecast || []).slice(0, 3).map((d) => d.windMaxKmh || 0)
  );
  const humidity = Number(current.humidityPct || 0);

  const triggered = [];
  for (const rule of rules) {
    const th = safeJsonParse(rule.threshold_json, {});
    let matches = false;

    if (rule.alert_type === 'HEAVY_RAINFALL' && maxDayRain >= Number(th.rainMm24h ?? 35)) {
      matches = true;
    } else if (rule.alert_type === 'HIGH_TEMPERATURE' && maxDayTemp >= Number(th.maxTempC ?? 38)) {
      matches = true;
    } else if (rule.alert_type === 'STRONG_WIND' && maxDayWind >= Number(th.windKmh ?? 30)) {
      matches = true;
    } else if (
      rule.alert_type === 'FUNGAL_FAVORABLE' &&
      humidity >= Number(th.humidityPct ?? 82) &&
      current.temperatureC >= Number(th.tempMinC ?? 20) &&
      current.temperatureC <= Number(th.tempMaxC ?? 32)
    ) {
      matches = true;
    }

    if (matches) {
      triggered.push({
        alertRuleId: rule.alert_rule_id,
        alertType: rule.alert_type,
        severity: rule.severity,
        category: 'AI_RISK_PREDICTION',
        title: pickLocalized(rule, 'title', l),
        message: pickLocalized(rule, 'message', l),
        cropRiskNote: pickLocalized(rule, 'crop_risk_note', l),
        ruleRow: rule,
      });
    }
  }

  // Always provide a clear irrigation & harvest weather summary based cleanly on observed metrics
  const irrigationAdvisory =
    maxDayRain >= 15
      ? l === 'te'
        ? 'రాబోయే 48 గంటల్లో వర్షం అవకాశం ఉన్నందున నీటి తడులు వాయిదా వేయండి.'
        : l === 'hi'
        ? 'अगले 48 घंटों में बारिश की संभावना है, इसलिए सिंचाई टालें।'
        : 'Rain expected in the next 48 hours; delay routine irrigation.'
      : maxDayTemp >= 35
      ? l === 'te'
        ? 'అధిక ఉష్ణోగ్రత ఉంది — ఉదయం/సాయంత్రం వేళల్లో తేలికపాటి తడి ఇవ్వండి.'
        : l === 'hi'
        ? 'उच्च तापमान है — सुबह या शाम के समय हल्की सिंचाई करें।'
        : 'Warm conditions observed — irrigate lightly during early morning or evening.'
      : l === 'te'
      ? 'నేల తేమను పరిశీలించి సాధారణ నీటి యాజమాన్యం కొనసాగించండి.'
      : l === 'hi'
      ? 'मिट्टी की नमी जांच कर सामान्य सिंचाई जारी रखें।'
      : 'Normal irrigation schedule recommended based on topsoil moisture check.';

  const harvestAdvisory =
    maxDayRain >= 15 || maxDayWind >= 30
      ? l === 'te'
        ? 'వర్షం/గాలుల కారణంగా కోత మరియు పంట ఆరబెట్టే పనులకు జాగ్రత్త వహించండి; కప్పడానికి టార్పాలిన్లు సిద్ధంగా ఉంచండి.'
        : l === 'hi'
        ? 'बारिश/तेज हवा के कारण कटाई व सुखाने में सावधानी रखें; तिरपाल तैयार रखें।'
        : 'Protect harvested produce with tarpaulins; schedule dry picking outside rain/wind windows.'
      : l === 'te'
      ? 'రాబోయే 2-3 రోజులు పంట కోత మరియు ఆరబెట్టడానికి అనుకూలంగా ఉంది.'
      : l === 'hi'
      ? 'आगामी 2-3 दिन फसल कटाई और सुखाने के लिए अनुकूल हैं।'
      : 'Weather window appears favorable for harvesting and drying over the next 2-3 days.';

  return {
    triggered,
    irrigationAdvisory,
    harvestAdvisory,
  };
}

async function getWeatherAndCropAlerts({ user, lat, lng, districtId, language = 'te', persistAlerts = false }) {
  const l = normalizeLang(language);
  const location = await resolveFarmCoordinates(user, lat, lng, districtId);

  const [rules] = await db.query(
    `SELECT * FROM weather_alerts WHERE is_active = 1 AND (district_id IS NULL OR district_id = ?)`,
    [location.districtId || 1]
  );

  let weatherData = null;
  let weatherError = null;
  try {
    weatherData = await fetchLiveWeather(location.latitude, location.longitude);
  } catch (err) {
    weatherError = err.message;
  }

  if (!weatherData) {
    return {
      success: true,
      weatherAvailable: false,
      weatherError,
      location,
      observedWeather: null,
      weeklyForecast: [],
      aiRiskPredictions: [],
      advisories: null,
      separationNotice: getDisclaimer('weatherSeparation', l),
      message:
        l === 'te'
          ? 'ప్రత్యక్ష వాతావరణ సేవ ప్రస్తుతం అందుబాటులో లేదు. ఇంటర్నెట్ కనెక్షన్ సరిచూడండి లేదా కొద్దిసేపటి తర్వాత ప్రయత్నించండి.'
          : l === 'hi'
          ? 'लाइव मौसम सेवा अभी उपलब्ध नहीं है। कृपया थोड़ी देर बाद पुनः प्रयास करें।'
          : 'Live external weather API is currently unreachable. No simulated weather data was generated.',
    };
  }

  const riskEval = evaluateRiskPredictions(weatherData, rules, l);

  if (persistAlerts && user?.user_id && riskEval.triggered.length > 0) {
    for (const item of riskEval.triggered) {
      const [recent] = await db.query(
        `SELECT farmer_alert_id FROM farmer_crop_alerts
         WHERE user_id = ? AND alert_type = ? AND date(created_at) = date('now')`,
        [user.user_id, item.alertType]
      ).catch(() => [[]]);

      if (recent.length === 0) {
        await db.execute(
          `INSERT INTO farmer_crop_alerts
           (user_id, farmer_id, district_id, alert_rule_id, alert_source, alert_type, severity,
            title_en, title_te, title_hi, message_en, message_te, message_hi, observed_weather_json)
           VALUES (?, ?, ?, ?, 'WEATHER_RISK_MODEL', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            user.user_id,
            user.farmer_id || null,
            location.districtId || null,
            item.alertRuleId,
            item.alertType,
            item.severity,
            item.ruleRow.title_en,
            item.ruleRow.title_te,
            item.ruleRow.title_hi,
            item.ruleRow.message_en,
            item.ruleRow.message_te,
            item.ruleRow.message_hi,
            JSON.stringify(weatherData.current),
          ]
        );
      }
    }
  }

  return {
    success: true,
    weatherAvailable: true,
    location,
    observedWeather: {
      source: weatherData.provider,
      type: 'METEOROLOGICAL_OBSERVATION_AND_FORECAST',
      ...weatherData.current,
    },
    weeklyForecast: weatherData.weeklyForecast,
    aiRiskPredictions: riskEval.triggered.map(({ ruleRow: _r, ...rest }) => rest),
    advisories: {
      irrigationAdvisory: riskEval.irrigationAdvisory,
      harvestAdvisory: riskEval.harvestAdvisory,
    },
    separationNotice: getDisclaimer('weatherSeparation', l),
  };
}

module.exports = { getWeatherAndCropAlerts, resolveFarmCoordinates };
