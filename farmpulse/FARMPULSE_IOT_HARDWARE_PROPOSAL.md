# FarmPulse Smart Agriculture & Cold-Storage IoT Hardware Add-On
## College Funding Proposal, Engineering Design & 20-Day Implementation Plan

- **Project Name:** FarmPulse — Integrated MERN + AI + IoT Smart Agriculture & Cold-Chain Platform
- **Hardware Module:** Dual-Node ESP32 Field Automation & ESP8266 Cold-Storage Telemetry System
- **Software Integration:** Connects directly to existing FarmPulse API (`POST /api/iot/readings`) → **MongoDB** → **React.js** Dashboard
- **Total Budget Requested:** **₹3,800** (Hard Cap: **₹4,000**, with ₹200 reserve)
- **Timeline:** **20 Days** (4 Phases)
- **Location of Software Codebase:** `C:\WDMS\farmpulse`

---

## 1. Executive Summary & Problem Statement

Small and marginal farmers in Telangana face two major losses:
1. **Over/under-irrigation & poor crop monitoring** due to lack of real-time soil moisture, temperature, humidity, and rain data.
2. **Post-harvest spoilage** inside cold-storage chambers when temperature drifts outside the safe range (e.g., 1–8 °C for vegetables) without instant alerts.

Our **FarmPulse** software platform (React.js + Node.js/Express + MongoDB + FastAPI ML + Capacitor Android) is already built with live dashboards, automated SMS/WhatsApp/FCM breach alerts, and an authenticated IoT ingestion endpoint (`POST /api/iot/readings`).

This proposal requests **₹3,800** to build a **working, live two-node IoT hardware prototype** that streams real-time sensor readings into MongoDB and automatically controls a demo irrigation pump while triggering cold-storage breach alerts on the React.js dashboard.

---

## 2. System Architecture (Hardware → FarmPulse Backend → MongoDB → React.js)

```mermaid
flowchart LR
    subgraph N1["Node 1: Field Automation (ESP32)"]
        SM["Capacitive Soil Moisture"]
        DH1["DHT22 Temp/Humidity"]
        RN["Rain Sensor (FC-37)"]
        LT["BH1750 Light Sensor"]
        OLED["0.96'' I2C OLED"]
        RL["5V Relay + Mini Pump"]
    end
    subgraph N2["Node 2: Cold-Storage Probe (ESP8266)"]
        DH2["DHT22 Chamber Sensor"]
        DS["DS18B20 Waterproof Probe"]
        BZ["Alert Buzzer + LED"]
    end
    API["FarmPulse Node/Express API<br/>POST /api/iot/readings"]
    DB[("MongoDB<br/>SensorReading & ColdStorageBatch")]
    UI["React.js Dashboard &<br/>Android App"]
    AL["SMS / WhatsApp / FCM<br/>Breach Alert Service"]

    SM & DH1 & RN & LT --> N1
    N1 --> OLED
    N1 --> RL
    DH2 & DS --> N2
    N2 --> BZ
    N1 -- "Wi-Fi HTTPS/JSON" --> API
    N2 -- "Wi-Fi HTTPS/JSON<br/>(Bearer IOT_INGEST_TOKEN)" --> API
    API --> DB
    API --> AL
    DB --> UI
```

---

## 3. Complete Bill of Materials (BOM) — Budget Plan (≤ ₹4,000)

*Prices are indicative Indian retail rates (Robu.in, Quartz Components, ElectronicsComp, Amazon.in, or local Koti/SP Road/city electronics market).*

| # | Component | Purpose | Qty | Est. Cost (₹) |
|---|---|---|---:|---:|
| 1 | **ESP32 DevKit V1 (30-pin, Wi-Fi/BLE)** | Node 1: Smart Field Controller | 1 | 420 |
| 2 | **ESP8266 NodeMCU v3** | Node 2: Cold-Storage Telemetry Node | 1 | 280 |
| 3 | **DHT22 (AM2302) Sensor** | Digital Temp & Humidity (1 Field + 1 Cold Chamber) | 2 | 520 |
| 4 | **Capacitive Soil Moisture Sensor v1.2** | Corrosion-resistant soil moisture % | 1 | 140 |
| 5 | **DS18B20 Waterproof Temp Probe** | Precision cold-chamber / soil probe (±0.5 °C) | 1 | 160 |
| 6 | **FC-37 Rain Drop Sensor Module** | Auto-pause irrigation when raining | 1 | 90 |
| 7 | **BH1750 I2C Light Sensor (GY-302)** | Sunlight/lux monitoring for crop health | 1 | 140 |
| 8 | **0.96" I2C OLED Display (SSD1306)** | Local live readout on field node | 1 | 210 |
| 9 | **5V Single-Channel Relay Module** | Drives irrigation water pump safely | 1 | 70 |
| 10 | **5V Mini Submersible DC Pump + 1m Tube** | Live automated watering demo | 1 | 190 |
| 11 | **Breadboard (830-pin MB-102)** | Solder-free prototyping | 1 | 120 |
| 12 | **Jumper Wire Set (M-M, M-F, F-F, 120 pcs)** | All node wiring | 1 | 140 |
| 13 | **5V 2A Power Adapter + USB Cable** | Stable power for ESP32 + pump | 1 | 220 |
| 14 | **18650 Li-Ion Cell + Holder + TP4056 Charger** | Portable field/demo battery backup | 1 | 280 |
| 15 | **4.7kΩ Resistors + LEDs + Active Buzzer** | Pull-up resistor + local breach alarm | 1 pack | 80 |
| 16 | **IP65 Small ABS Enclosure Box** | Weatherproof field casing | 1 | 240 |
| 17 | **Shipping, Cable Ties, Demo Pot/Tray & Contingency** | Buffer for replacements & demo setup | 1 lot | 500 |
| | **TOTAL ESTIMATED COST** | | | **₹3,800** |
| | **Unallocated Reserve (under ₹4,000 cap)** | | | **₹200** |

> **Cost-Saving Tip:** If funding is strictly tighter (e.g., ₹2,500), skip Node 2 (`ESP8266`), `BH1750`, and the `18650` battery pack and run all sensors on the single `ESP32` via USB power.

---

## 4. Exact Pin-by-Pin Wiring & Connections

### Node 1 — Field Automation & Smart Irrigation (`ESP32 DevKit V1`)

| Sensor / Module Pin | Connect to ESP32 Pin | Notes |
|---|---|---|
| **DHT22** `VCC` / `GND` / `DATA` | `3V3` / `GND` / `GPIO 4` | Use 10kΩ pull-up between `DATA` and `3V3` (built into PCB modules) |
| **Soil Moisture v1.2** `VCC` / `GND` / `AOUT` | `3V3` / `GND` / `GPIO 34` | ADC1 input (Wi-Fi safe) |
| **FC-37 Rain Sensor** `VCC` / `GND` / `DO` | `3V3` / `GND` / `GPIO 27` | LOW = Rain detected |
| **BH1750 Light Sensor** `VCC` / `GND` / `SDA` / `SCL` | `3V3` / `GND` / `GPIO 21` / `GPIO 22` | Shared I2C bus |
| **0.96" OLED (SSD1306)** `VCC` / `GND` / `SDA` / `SCL` | `3V3` / `GND` / `GPIO 21` / `GPIO 22` | Shared I2C bus (`0x3C`) |
| **5V Relay Module** `VCC` / `GND` / `IN` | `VIN (5V)` / `GND` / `GPIO 26` | Controls DC pump via COM/NO |
| **Mini Water Pump** `+` / `-` | Relay `NO` (COM → `+5V`) / `GND` | **Never** power pump directly from a GPIO pin |

### Node 2 — Cold-Storage Telemetry & Breach Alert (`ESP8266 NodeMCU`)

| Sensor / Module Pin | Connect to NodeMCU Pin | Notes |
|---|---|---|
| **DHT22** `VCC` / `GND` / `DATA` | `3V3` / `GND` / `D2 (GPIO 4)` | Ambient chamber humidity & temp |
| **DS18B20 Probe** `Red` / `Black` / `Yellow` | `3V3` / `GND` / `D4 (GPIO 2)` | Add **4.7kΩ resistor** between `Yellow (DATA)` and `3V3` |
| **Active Buzzer** `+` / `-` | `D5 (GPIO 14)` / `GND` | Sounds when temp > `maxTemp` (8 °C) |
| **Red Alert LED** `+` (via 220Ω) / `-` | `D6 (GPIO 12)` / `GND` | Blinks on temperature breach |

> **Safety Note:** Always keep water tubing away from the breadboard and ESP32. Use low-voltage **5V DC** only — no mains (230V AC) wiring is required for this college prototype.

---

## 5. Step-by-Step Software & Firmware Integration

### Step 1: Configure FarmPulse Backend (`server/.env`)
Add a private device token to `C:\WDMS\farmpulse\server\.env`:
```env
IOT_INGEST_TOKEN=replace-with-a-random-secret-token
```
Restart the backend (`npm run dev:all`). Note the MongoDB `_id` of a `ColdStorageBatch` record from the **Cold Storage** page or MongoDB Compass (`farmpulse.coldstoragebatches`).

### Step 2: Arduino IDE Setup
Install **Arduino IDE 2.x** and add these libraries:
- `ESP32` board package (Espressif Systems) & `ESP8266` board package
- `DHT sensor library` (Adafruit) + `Adafruit Unified Sensor`
- `OneWire` + `DallasTemperature`
- `Adafruit SSD1306` + `Adafruit GFX` + `BH1750`

### Step 3: Flash Node 2 Firmware (Cold-Storage Telemetry → MongoDB)
```cpp
#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <WiFiClient.h>
#include <DHT.h>
#include <OneWire.h>
#include <DallasTemperature.h>

const char* WIFI_SSID = "YOUR_WIFI_NAME";
const char* WIFI_PASS = "YOUR_WIFI_PASSWORD";
// For local LAN testing use your PC IP (e.g. http://192.168.1.10:5001/api/iot/readings)
// For deployed production use https://api.your-domain.com/api/iot/readings
const char* API_URL   = "http://192.168.1.10:5001/api/iot/readings";
const char* IOT_TOKEN = "YOUR_IOT_INGEST_TOKEN";
const char* BATCH_ID  = "YOUR_COLD_STORAGE_BATCH_MONGO_ID";

#define DHTPIN D2
#define DHTTYPE DHT22
#define ONE_WIRE_BUS D4
#define BUZZER_PIN D5
#define LED_PIN D6

DHT dht(DHTPIN, DHTTYPE);
OneWire oneWire(ONE_WIRE_BUS);
DallasTemperature ds18b20(&oneWire);

void setup() {
  Serial.begin(115200);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(LED_PIN, OUTPUT);
  dht.begin();
  ds18b20.begin();
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) { delay(500); Serial.print("."); }
  Serial.println("\nWiFi connected!");
}

void loop() {
  float hum = dht.readHumidity();
  float airTemp = dht.readTemperature();
  ds18b20.requestTemperatures();
  float probeTemp = ds18b20.getTempCByIndex(0);
  float temp = (probeTemp > -40 && probeTemp < 85) ? probeTemp : airTemp;

  if (!isnan(temp) && !isnan(hum)) {
    bool breached = (temp < 1.0 || temp > 8.0);
    digitalWrite(BUZZER_PIN, breached ? HIGH : LOW);
    digitalWrite(LED_PIN, breached ? HIGH : LOW);

    if (WiFi.status() == WL_CONNECTED) {
      WiFiClient client;
      HTTPClient http;
      http.begin(client, API_URL);
      http.addHeader("Content-Type", "application/json");
      http.addHeader("Authorization", String("Bearer ") + IOT_TOKEN);
      String payload = "{\"batchId\":\"" + String(BATCH_ID) +
                       "\",\"temperature\":" + String(temp, 1) +
                       ",\"humidity\":" + String(hum, 1) +
                       ",\"source\":\"esp8266-cold-probe\"}";
      int code = http.POST(payload);
      Serial.printf("POST %d | Temp: %.1f C | Hum: %.1f%%\n", code, temp, hum);
      http.end();
    }
  }
  delay(15000); // Send reading every 15 seconds
}
```
> **Note:** On a deployed HTTPS API, replace `WiFiClient` with `WiFiClientSecure` and configure the server's CA certificate (do not disable TLS validation in production).

### Step 4: Node 1 Field Logic (`ESP32`)
Every 5 seconds:
1. Read soil moisture % (calibrate dry value in air = `0%`, submerged cup = `100%`), DHT22 temp/humidity, BH1750 lux, and rain sensor.
2. Update the `0.96"` OLED screen locally.
3. **Auto-Irrigation Rule:** Turn Relay `ON` (run pump for 5 sec) **only if** `soilMoisture < 35%` **AND** `rainDetected == false`.
4. Send JSON telemetry to FarmPulse API (`POST /api/iot/readings`) over Wi-Fi.

### Step 5: Verify Live in MongoDB & React.js
1. Trigger a cold-storage breach demo by warming the DS18B20 probe with your fingers (> 8 °C).
2. Confirm buzzer sounds + red LED blinks.
3. Confirm new document appears in MongoDB collection `sensorreadings` with `breached: true`.
4. Confirm `ColdStorageBatch.breachActive` flips to `true` and alert is logged in `smsalerts` (and dispatched via SMS/WhatsApp/FCM when provider keys are configured).

---

## 6. 20-Day Implementation Schedule

| Phase | Days | Tasks & Deliverables | Milestone |
|---|---|---|---|
| **Phase 1: Procurement & Bench Setup** | Days 1–3 | Purchase BOM items (₹3,800). Verify ESP32/ESP8266 USB drivers, install Arduino IDE & libraries, configure `IOT_INGEST_TOKEN` in `server/.env`. | All parts tested individually on USB |
| **Phase 2: Node 1 (Field Automation)** | Days 4–8 | Wire DHT22, Soil Moisture, Rain Sensor, BH1750, OLED, Relay & Pump on breadboard. Calibrate dry/wet soil thresholds. Test auto-irrigation & rain override. | Working standalone irrigation demo |
| **Phase 3: Node 2 (Cold Storage) & API** | Days 9–13 | Wire NodeMCU + DHT22 + DS18B20 (4.7kΩ pull-up) + buzzer + LED. Flash firmware posting to `POST /api/iot/readings`. Verify MongoDB `sensorreadings` & breach alerts. | End-to-end live telemetry in MongoDB |
| **Phase 4: Enclosure & Calibration** | Days 14–16 | Mount Node 1 in IP65 box, waterproof tubing for demo pot, test 18650 battery backup, stress-test 2-hour continuous run & Wi-Fi reconnect logic. | Ruggedized portable prototype |
| **Phase 5: Final QA & Presentation** | Days 17–20 | Record 2-min live demo video (soil dry → pump ON → rain → pump OFF; probe warm → buzzer + DB breach alert). Prepare viva slides, circuit diagram, & final expenditure bills. | Submission & Live College Demo |

---

## 7. Expected Outcomes & Measurable Impact

- **25–35% water savings** via moisture-threshold + rain-interlocked irrigation.
- **Instant cold-chain spoilage prevention** via 15-second telemetry and breach alerts (< 1 min latency).
- **Direct MongoDB + React.js integration** (no third-party paid cloud dashboard like Blynk/ThingSpeak required).
- **Affordable & scalable** for student labs, FPOs, and small Telangana farms (~₹3,800 prototype; bulk production unit < ₹1,500).

---

## 8. Faculty Funding Request & Sign-Off Block

- **Requested Grant Amount:** **₹4,000** (Estimated spend: ₹3,800 + ₹200 reserve)
- **Utilization:** Hardware prototyping components, enclosure, and demo accessories only (all software, MongoDB backend, React.js web app, and Android app are already built by the team).
- **Accountability:** Original GST invoices/receipts for every component will be submitted to the department upon completion on Day 20.

| Role | Name | Signature & Date |
|---|---|---|
| Student Team Lead | `[Insert Name & Roll No.]` | _____________________ |
| Faculty Guide | `[Insert Name & Dept.]` | _____________________ |
| HOD / Funding Coordinator | `[Insert Name]` | _____________________ |
