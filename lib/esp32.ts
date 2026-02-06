import AsyncStorage from "@react-native-async-storage/async-storage";

const ESP32_IP_KEY = "esp32_ip_address";
const READINGS_LOG_KEY = "sensor_readings_log";
const MAX_LOG_ENTRIES = 200;

export interface SensorReading {
  id: string;
  temperature: number;
  humidity: number;
  pressure: number;
  timestamp: number;
}

export async function getEsp32Ip(): Promise<string> {
  const stored = await AsyncStorage.getItem(ESP32_IP_KEY);
  return stored || "192.168.1.164";
}

export async function setEsp32Ip(ip: string): Promise<void> {
  await AsyncStorage.setItem(ESP32_IP_KEY, ip);
}

function parseResponse(data: any): { temperature: number; humidity: number; pressure: number } | null {
  if (!data || typeof data !== "object") return null;

  const tempKeys = ["temperature", "temp", "Temperature", "Temp", "t"];
  const humKeys = ["humidity", "hum", "Humidity", "Hum", "h"];
  const pressKeys = ["pressure", "press", "Pressure", "Press", "p", "baro", "barometer"];

  let temperature: number | null = null;
  let humidity: number | null = null;
  let pressure: number | null = null;

  for (const key of tempKeys) {
    if (data[key] !== undefined && data[key] !== null) {
      temperature = parseFloat(data[key]);
      break;
    }
  }

  for (const key of humKeys) {
    if (data[key] !== undefined && data[key] !== null) {
      humidity = parseFloat(data[key]);
      break;
    }
  }

  for (const key of pressKeys) {
    if (data[key] !== undefined && data[key] !== null) {
      pressure = parseFloat(data[key]);
      break;
    }
  }

  if (temperature === null || humidity === null || pressure === null) return null;
  if (isNaN(temperature) || isNaN(humidity) || isNaN(pressure)) return null;

  return { temperature, humidity, pressure };
}

export async function fetchSensorData(ip?: string): Promise<SensorReading> {
  const address = ip || (await getEsp32Ip());
  const url = `http://${address}/`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await globalThis.fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`ESP32 responded with status ${response.status}`);
    }

    const raw = await response.json();
    const parsed = parseResponse(raw);

    if (!parsed) {
      throw new Error("Could not parse sensor data from ESP32 response");
    }

    return {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      ...parsed,
      timestamp: Date.now(),
    };
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error.name === "AbortError") {
      throw new Error("Connection timed out. Make sure your phone is on the same Wi-Fi as the ESP32.");
    }
    throw error;
  }
}

export async function saveReading(reading: SensorReading): Promise<void> {
  const existing = await getReadingsLog();
  const updated = [reading, ...existing].slice(0, MAX_LOG_ENTRIES);
  await AsyncStorage.setItem(READINGS_LOG_KEY, JSON.stringify(updated));
}

export async function getReadingsLog(): Promise<SensorReading[]> {
  const stored = await AsyncStorage.getItem(READINGS_LOG_KEY);
  if (!stored) return [];
  try {
    return JSON.parse(stored);
  } catch {
    return [];
  }
}

export async function clearReadingsLog(): Promise<void> {
  await AsyncStorage.removeItem(READINGS_LOG_KEY);
}
