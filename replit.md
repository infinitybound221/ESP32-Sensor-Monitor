# SensorHub - replit.md

## Overview

SensorHub is a React Native (Expo) mobile application that serves as a dashboard for monitoring and controlling an ESP32 microcontroller. The app displays real-time sensor data (temperature, humidity, air pressure), allows toggling output pins, and shows button states from the ESP32. It features a dark-themed UI with animations, local data logging, and configurable auto-refresh intervals. The project includes an Express backend server, though the primary ESP32 communication happens directly from the client to the device's local IP address.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend (Expo/React Native)
- **Framework**: Expo SDK 54 with React Native 0.81, using the new architecture (`newArchEnabled: true`)
- **Routing**: expo-router v6 with file-based routing (`app/` directory). Currently a single-screen app with `app/index.tsx` as the main dashboard
- **State Management**: React Query (`@tanstack/react-query`) for server state, React `useState` for local UI state
- **Styling**: React Native `StyleSheet` with a custom dark color theme defined in `constants/colors.ts`
- **Fonts**: Space Grotesk (Google Fonts) loaded via `@expo-google-fonts/space-grotesk`
- **Animations**: `react-native-reanimated` for spring animations, fade-ins, and pulse effects
- **Haptic Feedback**: `expo-haptics` for tactile responses on pin toggles
- **Local Storage**: `@react-native-async-storage/async-storage` for persisting ESP32 IP address and sensor reading logs

### ESP32 Communication (`lib/esp32.ts`)
- Direct HTTP communication from the mobile app to the ESP32's local IP address
- Flexible JSON response parsing that accepts multiple key name conventions (e.g., "temperature", "temp", "t")
- Supports 10 output pins and 10 button inputs
- Reading history stored locally (up to 200 entries) using AsyncStorage
- No server-side proxy — the app talks directly to the ESP32 on the local network

### Backend (Express Server)
- **Runtime**: Node.js with Express v5
- **Location**: `server/` directory with `index.ts` (entry), `routes.ts` (API routes), and `storage.ts` (data layer)
- **CORS**: Configured to allow Replit domains and localhost origins for Expo web development
- **Storage**: Currently uses in-memory storage (`MemStorage` class) with a User model. The storage interface (`IStorage`) is designed for easy swapping to a database-backed implementation
- **Build**: Server is bundled with esbuild for production (`server_dist/`)
- **Purpose**: The server is minimal — it primarily serves the landing page and could be extended for user authentication or data persistence

### Database Schema (`shared/schema.ts`)
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema**: Single `users` table with `id` (UUID), `username`, and `password` fields
- **Validation**: Uses `drizzle-zod` for insert schema validation
- **Config**: `drizzle.config.ts` reads `DATABASE_URL` environment variable, migrations output to `./migrations`
- **Current State**: Schema exists but storage layer uses in-memory Map — database integration is prepared but not fully wired up

### Key Components
- `SensorCard` — Displays individual sensor readings (temp/humidity/pressure) with animated updates
- `PinControl` — Toggle switches for ESP32 output pins with haptic feedback
- `ButtonStatus` — Shows ESP32 button input states (pressed/not pressed)
- `ConnectionStatus` — Displays ESP32 connectivity status with animated pulse indicator
- `ReadingLogItem` — Renders individual entries in the sensor reading history
- `ErrorBoundary` / `ErrorFallback` — Error handling with restart capability

### Build & Development
- **Dev Mode**: Two processes — `expo:dev` for the Expo dev server and `server:dev` for the Express backend
- **Production**: Static Expo web build via custom `scripts/build.js`, server bundled with esbuild
- **Database Migrations**: `drizzle-kit push` via `db:push` script
- **Patches**: Uses `patch-package` (runs on `postinstall`)

## External Dependencies

### Core Services
- **PostgreSQL**: Database configured via `DATABASE_URL` environment variable, used with Drizzle ORM. Schema defined but storage layer currently in-memory
- **ESP32 Microcontroller**: The primary external device — communicates over local HTTP on a configurable IP address (default `192.168.1.164`). Returns JSON with sensor data and accepts pin control commands

### Key NPM Packages
- **expo** (~54.0.27) — Mobile app framework
- **express** (^5.0.1) — Backend HTTP server
- **drizzle-orm** (^0.39.3) + **drizzle-zod** — Database ORM and validation
- **pg** (^8.16.3) — PostgreSQL client driver
- **@tanstack/react-query** (^5.83.0) — Async state management
- **react-native-reanimated** (~4.1.1) — Animations
- **@react-native-async-storage/async-storage** (2.2.0) — Local key-value storage
- **http-proxy-middleware** (^3.0.5) — Development proxy setup

### Replit Integration
- Uses `REPLIT_DEV_DOMAIN` for dev server URLs and CORS configuration
- Uses `REPLIT_INTERNAL_APP_DOMAIN` for production deployment domain detection
- Landing page template at `server/templates/landing-page.html` for web deployment