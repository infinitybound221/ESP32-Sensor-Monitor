import AsyncStorage from "@react-native-async-storage/async-storage";

const ESP32_IP_KEY = "esp32_ip_address";
const READINGS_LOG_KEY = "sensor_readings_log";
const MAX_LOG_ENTRIES = 200;

export const OUTPUT_PIN_COUNT = 7;

export interface SensorReading {
  id: string;
  temperature: number;
  humidity: number;
  pressure: number;
  timestamp: number;
}

export interface PinStates {
  outputs: boolean[];
  buttons: boolean[];
}

export const PIN_PAIRS = [
  { output: 2, button: 19 },
  { output: 4, button: 23 },
  { output: 5, button: 25 },
  { output: 12, button: 26 },
  { output: 13, button: 27 },
  { output: 14, button: 32 },
  { output: 15, button: 33 },
];

export interface Esp32Data {
  sensor: SensorReading;
  pins: PinStates;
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

function parsePinStates(data: any): PinStates {
  const defaultOutputs = Array(OUTPUT_PIN_COUNT).fill(false);
  const defaultButtons = Array(OUTPUT_PIN_COUNT).fill(false);

  if (!data || typeof data !== "object") {
    return { outputs: defaultOutputs, buttons: defaultButtons };
  }

  const outputs = Array.isArray(data.outputs)
    ? data.outputs.map((v: any) => v === 1 || v === true).slice(0, OUTPUT_PIN_COUNT)
    : defaultOutputs;

  const buttons = Array.isArray(data.buttons)
    ? data.buttons.map((v: any) => v === 1 || v === true).slice(0, OUTPUT_PIN_COUNT)
    : defaultButtons;

  while (outputs.length < OUTPUT_PIN_COUNT) outputs.push(false);
  while (buttons.length < OUTPUT_PIN_COUNT) buttons.push(false);

  return { outputs, buttons };
}

async function espFetch(url: string, options?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await globalThis.fetch(url, {
      ...options,
      signal: controller.signal,
      headers: { Accept: "application/json", ...(options?.headers || {}) },
    });
    clearTimeout(timeoutId);
    if (!response.ok) {
      throw new Error(`ESP32 responded with status ${response.status}`);
    }
    return response;
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error.name === "AbortError") {
      throw new Error("Connection timed out. Make sure your phone is on the same Wi-Fi as the ESP32.");
    }
    throw error;
  }
}

export async function fetchAllData(ip?: string): Promise<Esp32Data> {
  const address = ip || (await getEsp32Ip());
  const url = `http://${address}/`;

  const response = await espFetch(url);
  const raw = await response.json();

  const parsed = parseResponse(raw);
  if (!parsed) {
    throw new Error("Could not parse sensor data from ESP32 response");
  }

  const pins = parsePinStates(raw);

  return {
    sensor: {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      ...parsed,
      timestamp: Date.now(),
    },
    pins,
  };
}

export async function fetchSensorData(ip?: string): Promise<SensorReading> {
  const data = await fetchAllData(ip);
  return data.sensor;
}

export async function setOutputPin(pinIndex: number, state: boolean, ip?: string): Promise<PinStates> {
  const address = ip || (await getEsp32Ip());
  const url = `http://${address}/pin?id=${pinIndex}&state=${state ? 1 : 0}`;

  const response = await espFetch(url, { method: "GET" });
  const raw = await response.json();
  return parsePinStates(raw);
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
