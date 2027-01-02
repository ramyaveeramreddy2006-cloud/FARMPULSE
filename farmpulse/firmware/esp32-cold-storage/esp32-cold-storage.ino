#include <WiFi.h>
#include <HTTPClient.h>
#include <Wire.h>
#include <DHT.h>
#include "secrets.h"

// Bench prototype wiring: DHT22 DATA -> GPIO 4; capacitive soil analog -> GPIO 34;
// rain digital output -> GPIO 27. Use 3.3V logic and common GND.
#define DHT_PIN 4
#define DHT_TYPE DHT22
#define SOIL_PIN 34
#define RAIN_PIN 27
#define I2C_SDA_PIN 21
#define I2C_SCL_PIN 22
#define BH1750_ADDRESS 0x23
#define SEND_INTERVAL_MS 15000UL
#define SOIL_DRY_THRESHOLD_PCT 35.0f

DHT dht(DHT_PIN, DHT_TYPE);
unsigned long lastSentAt = 0;
int soilDryRaw = 3200; // Calibrate with actual sensor in dry soil.
int soilWetRaw = 1400; // Calibrate in moist soil; ESP32 ADC counts vary by board.
bool lightSensorPresent = false;

float readLightLux() {
  if (!lightSensorPresent) return NAN;
  Wire.beginTransmission(BH1750_ADDRESS);
  Wire.write(0x10);
  if (Wire.endTransmission() != 0) return NAN;
  delay(180);
  Wire.requestFrom(BH1750_ADDRESS, 2);
  if (Wire.available() < 2) return NAN;
  uint16_t raw = (uint16_t(Wire.read()) << 8) | uint16_t(Wire.read());
  return raw / 1.2f;
}

float soilMoisturePct() {
  int raw = analogRead(SOIL_PIN);
  if (soilDryRaw == soilWetRaw) return NAN;
  float pct = 100.0f * (soilDryRaw - raw) / (soilDryRaw - soilWetRaw);
  return constrain(pct, 0.0f, 100.0f);
}

void connectWifi() {
  if (WiFi.status() == WL_CONNECTED) return;
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting to Wi-Fi");
  unsigned long started = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - started < 20000UL) {
    delay(400);
    Serial.print('.');
  }
  Serial.println();
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("Connected; device IP: ");
    Serial.println(WiFi.localIP());
  }
}

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);
  pinMode(RAIN_PIN, INPUT_PULLUP);
  Wire.begin(I2C_SDA_PIN, I2C_SCL_PIN);
  Wire.beginTransmission(BH1750_ADDRESS);
  lightSensorPresent = Wire.endTransmission() == 0;
  dht.begin();
  connectWifi();
}

void loop() {
  if (millis() - lastSentAt < SEND_INTERVAL_MS) {
    delay(100);
    return;
  }
  lastSentAt = millis();
  connectWifi();

  float humidity = dht.readHumidity();
  float temperatureC = dht.readTemperature();
  float soilPct = soilMoisturePct();
  // Many low-cost rain boards assert LOW when wet. Verify the board indicator/polarity before use.
  bool rainDetected = digitalRead(RAIN_PIN) == LOW;
  float lightLux = readLightLux();
  if (!isfinite(temperatureC) || !isfinite(humidity) || !isfinite(soilPct)) {
    Serial.println("Sensor read invalid; skipping send.");
    return;
  }
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("Offline: no telemetry sent; retrying next interval.");
    return;
  }

  String payload = "{\"temperature\":" + String(temperatureC, 1) +
    ",\"humidity\":" + String(humidity, 1) +
    ",\"soilMoisturePct\":" + String(soilPct, 1) +
    ",\"rainDetected\":" + String(rainDetected ? "true" : "false") +
    (isfinite(lightLux) ? ",\"lightLux\":" + String(lightLux, 1) : "") +
    ",\"source\":\"esp32-farm-node\"}";

  WiFiClient client;
  HTTPClient http;
  if (!http.begin(client, FARM_PULSE_API_URL)) {
    Serial.println("Could not initialize HTTP client.");
    return;
  }
  http.setTimeout(5000);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("Authorization", String("Bearer ") + DEVICE_TOKEN);
  int code = http.POST(payload);
  Serial.printf("POST %d | %.1f C | %.1f%% RH | soil %.1f%% | rain %s\n", code, temperatureC, humidity, soilPct, rainDetected ? "yes" : "no");
  if (code > 0) Serial.println(http.getString());
  http.end();

  // Advisory only: never actuate a pump from this starter firmware.
  if (rainDetected) Serial.println("Irrigation advisory: rain lock; do not irrigate.");
  else if (soilPct < SOIL_DRY_THRESHOLD_PCT) Serial.println("Irrigation advisory: soil reads dry; verify manually.");
  else Serial.println("Irrigation advisory: moisture threshold not reached.");
}
