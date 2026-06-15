"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { attendanceService } from "@/services/attendance.service";
import type { AttendanceSettings } from "@/types/attendance";
import {
  formatMapLocation,
  getGoogleMapsEmbedUrl,
  getGoogleMapsUrl,
  parseGoogleMapsLocation,
  type MapLocation,
} from "@/utils/googleMaps";

const targetAccuracyMeters = 20;
const locationTimeoutMs = 15000;

function getBestCurrentPosition() {
  return new Promise<GeolocationPosition>((resolve, reject) => {
    let bestPosition: GeolocationPosition | null = null;
    let watchId: number | null = null;
    let settled = false;

    function finish(position?: GeolocationPosition) {
      if (settled) return;
      settled = true;
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      window.clearTimeout(timer);
      if (position) {
        resolve(position);
        return;
      }
      reject(new Error("تعذر تحديد الموقع الحالي"));
    }

    const timer = window.setTimeout(() => finish(bestPosition ?? undefined), locationTimeoutMs);

    watchId = navigator.geolocation.watchPosition(
      (position) => {
        if (!bestPosition || position.coords.accuracy < bestPosition.coords.accuracy) {
          bestPosition = position;
        }
        if (position.coords.accuracy <= targetAccuracyMeters) finish(position);
      },
      () => finish(bestPosition ?? undefined),
      { enableHighAccuracy: true, maximumAge: 0, timeout: locationTimeoutMs },
    );
  });
}

export function AttendanceLocationCard() {
  const [settings, setSettings] = useState<AttendanceSettings | null>(null);
  const [mapValue, setMapValue] = useState("");
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "error">("success");

  const selectedLocation = settings && Number.isFinite(settings.check_in_latitude) && Number.isFinite(settings.check_in_longitude)
    ? { latitude: settings.check_in_latitude, longitude: settings.check_in_longitude }
    : null;
  const previewLocation = mapValue.trim() ? parseGoogleMapsLocation(mapValue) : selectedLocation;
  const radiusMeters = settings?.check_in_radius_meters ?? 100;

  async function loadSettings() {
    try {
      const nextSettings = await attendanceService.getSettings();
      setSettings(nextSettings);
      if (Number.isFinite(nextSettings.check_in_latitude) && Number.isFinite(nextSettings.check_in_longitude)) {
        setMapValue(formatMapLocation({
          latitude: nextSettings.check_in_latitude,
          longitude: nextSettings.check_in_longitude,
        }));
      }
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر تحميل موقع التحضير");
    }
  }

  async function saveLocation(location?: MapLocation) {
    if (!settings) return;

    try {
      const nextSettings = await attendanceService.updateSettings({
        check_in_latitude: location?.latitude ?? settings.check_in_latitude,
        check_in_longitude: location?.longitude ?? settings.check_in_longitude,
        check_in_radius_meters: radiusMeters,
      });
      setSettings(nextSettings);
      setMessage("");
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر حفظ موقع التحضير");
    }
  }

  async function saveCurrentForm() {
    const location = mapValue.trim() ? parseGoogleMapsLocation(mapValue) : selectedLocation;
    if (!location) {
      setMessageTone("error");
      setMessage("تعذر قراءة موقع Google Maps");
      return;
    }

    setMapValue(formatMapLocation(location));
    await saveLocation(location);
  }

  async function handleCurrentLocation() {
    if (!navigator.geolocation) {
      setMessageTone("error");
      setMessage("المتصفح لا يدعم تحديد الموقع");
      return;
    }

    setMessage("");
    try {
      const position = await getBestCurrentPosition();
      setMapValue(formatMapLocation({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      }));
      setMessage("");
    } catch {
      setMessageTone("error");
      setMessage("تعذر تحديد الموقع الحالي");
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSettings();
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="grid gap-4">
      {message ? <Alert tone={messageTone}>{message}</Alert> : null}

      {settings ? (
        <div className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <Field label="رابط Google Maps أو الإحداثيات">
              <Input value={mapValue} placeholder="24.713600,46.675300" onChange={(event) => setMapValue(event.target.value)} />
            </Field>
            <div className="flex items-end">
              <Button variant="secondary" onClick={() => void handleCurrentLocation()}>موقعي الحالي</Button>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <Field label="النطاق المسموح بالمتر">
              <Input type="number" min={1} value={radiusMeters} onChange={(event) => setSettings({ ...settings, check_in_radius_meters: Number(event.target.value) || 1 })} />
            </Field>
          </div>

          <div className="flex justify-end">
            <Button onClick={() => void saveCurrentForm()}>حفظ</Button>
          </div>

          {previewLocation ? (
            <div className="grid gap-3">
              <iframe
                title="موقع التحضير"
                src={getGoogleMapsEmbedUrl(previewLocation)}
                className="h-72 w-full rounded-xl border border-zinc-200"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
              <div className="flex justify-end">
                <Button type="button" variant="secondary" onClick={() => window.open(getGoogleMapsUrl(previewLocation), "_blank", "noopener,noreferrer")}>
                  فتح في Google Maps
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1 text-sm font-semibold text-zinc-700">
      {label}
      {children}
    </label>
  );
}
