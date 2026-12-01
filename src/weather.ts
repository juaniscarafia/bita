import type { Result, WeatherData, WeatherCondition } from './types';
export type Fetcher = (
  url: string,
  options: { signal: AbortSignal },
) => Promise<{ ok: boolean; status?: number; json: () => Promise<unknown> }>;
interface Place {
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
}
interface GeoResponse {
  results?: Place[];
}
interface Detected {
  success?: boolean;
  city?: string;
  region?: string;
  country?: string;
  latitude: number;
  longitude: number;
}
interface Forecast {
  current?: { temperature_2m: number; weather_code: number };
}
interface Fallback {
  current_condition?: Array<{
    temp_C?: string;
    weatherCode?: string;
    lang_es?: Array<{ value: string }>;
    weatherDesc?: Array<{ value: string }>;
  }>;
}

async function getJson<T>(fetcher: Fetcher, url: string): Promise<T> {
  const response = await fetcher(url, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw Error(`HTTP ${response.status}`);
  return (await response.json()) as T;
}
function describe(code: number) {
  return code === 0
    ? 'Despejado'
    : code <= 3
      ? 'Parcialmente nublado'
      : code <= 48
        ? 'Niebla'
        : code <= 67
          ? 'Lluvia'
          : code <= 77
            ? 'Nieve'
            : code <= 82
              ? 'Chaparrones'
              : code <= 86
                ? 'Nieve'
                : 'Tormenta';
}
function condition(provider: string, value: unknown): WeatherCondition {
  const code = Number(value);
  if (provider === 'Open-Meteo') {
    if (code === 0) return 'sun';
    if (code === 1 || code === 2) return 'partly-cloudy';
    if (code === 3) return 'cloud';
    if ([45, 48].includes(code)) return 'fog';
    if ([95, 96, 99].includes(code)) return 'storm';
    if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
    if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'rain';
  } else {
    if (code === 113) return 'sun';
    if (code === 116) return 'partly-cloudy';
    if ([119, 122].includes(code)) return 'cloud';
    if ([143, 248, 260].includes(code)) return 'fog';
    if ([200, 386, 389, 392, 395].includes(code)) return 'storm';
    if (
      [
        179, 182, 185, 227, 230, 281, 284, 311, 314, 317, 320, 323, 326, 329, 332, 335, 338, 350,
        362, 365, 368, 371, 374, 377,
      ].includes(code)
    )
      return 'snow';
    if ([176, 263, 266, 293, 296, 299, 302, 305, 308, 353, 356, 359].includes(code)) return 'rain';
  }
  return 'unknown';
}
async function weather(
  city: string | null,
  fetcher: Fetcher = fetch,
): Promise<Result<WeatherData>> {
  const automatic = city === null;
  if (!automatic && (typeof city !== 'string' || city.trim().length < 2 || city.length > 100))
    return { error: 'Ingresá el nombre de una ciudad.' };
  let place: Place;
  if (automatic) {
    try {
      const detected = await getJson<Detected>(fetcher, 'https://ipwho.is/?lang=es');
      if (
        detected.success !== true ||
        !Number.isFinite(detected.latitude) ||
        !Number.isFinite(detected.longitude) ||
        Math.abs(detected.latitude) > 90 ||
        Math.abs(detected.longitude) > 180
      )
        throw Error('Ubicación no disponible');
      place = {
        name: detected.city || 'Ubicación aproximada',
        admin1: detected.region,
        country: detected.country,
        latitude: detected.latitude,
        longitude: detected.longitude,
      };
    } catch {
      return { error: 'No pudimos detectar tu ubicación. Podés buscar tu ciudad manualmente.' };
    }
  } else {
    try {
      const geo = await getJson<GeoResponse>(
        fetcher,
        'https://geocoding-api.open-meteo.com/v1/search?name=' +
          encodeURIComponent(city.trim()) +
          '&count=1&language=es',
      );
      const found = geo.results?.[0];
      if (!found) return { error: 'No encontramos esa ciudad. Probá con su nombre completo.' };
      place = found;
      if (!Number.isFinite(place.latitude) || !Number.isFinite(place.longitude))
        throw Error('Coordenadas inválidas');
    } catch {
      return { error: 'No pudimos buscar la ciudad. Volvé a intentar en unos minutos.' };
    }
  }
  const location = [place.name, place.admin1, place.country]
    .filter(Boolean)
    .filter((v, i, a) => a.indexOf(v) === i)
    .join(', ');
  try {
    const data = await getJson<Forecast>(
      fetcher,
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code&timezone=auto`,
    );
    if (
      !data.current ||
      !Number.isFinite(data.current.temperature_2m) ||
      !Number.isFinite(data.current.weather_code)
    )
      throw Error('Datos incompletos');
    return {
      location,
      temperature: data.current.temperature_2m,
      condition: condition('Open-Meteo', data.current.weather_code),
      description: describe(data.current.weather_code),
      provider: 'Open-Meteo',
      updatedAt: Date.now(),
    };
  } catch {
    try {
      const data = await getJson<Fallback>(
        fetcher,
        `https://wttr.in/${place.latitude},${place.longitude}?format=j1&lang=es`,
      );
      const current = data.current_condition?.[0];
      const temperature = Number(current?.temp_C);
      if (!current || !Number.isFinite(temperature)) throw Error('Datos incompletos');
      return {
        location,
        temperature,
        condition: condition('wttr.in', current.weatherCode),
        description:
          current.lang_es?.[0]?.value || current.weatherDesc?.[0]?.value || 'Condiciones actuales',
        provider: 'wttr.in',
        updatedAt: Date.now(),
      };
    } catch {
      return {
        error: 'Los servicios de clima no están disponibles. Reintentaremos en unos minutos.',
      };
    }
  }
}
export { weather };
