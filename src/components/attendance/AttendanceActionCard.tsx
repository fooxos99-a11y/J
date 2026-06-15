"use client";

import { useCallback, useEffect, useState } from "react";
import { AttendancePermissionModal } from "@/components/attendance/AttendancePermissionModal";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Spinner } from "@/components/ui/Spinner";
import { attendanceService } from "@/services/attendance.service";
import type { AttendanceEntry } from "@/types/attendance";
import { getDistanceMeters } from "@/utils/attendance";

type AttendanceActionCardProps = {
  employeeId: string;
};

export function AttendanceActionCard({ employeeId }: AttendanceActionCardProps) {
  const [entries, setEntries] = useState<AttendanceEntry[]>([]);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "error">("success");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [permissionOpen, setPermissionOpen] = useState(false);

  const openEntry = entries.find((entry) => !entry.check_out_at);

  const loadEntries = useCallback(async () => {
    setLoading(true);
    if (!employeeId) {
      setLoading(false);
      return;
    }

    try {
      setEntries(await attendanceService.getTodayEntries(employeeId));
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر تحميل الحضور");
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  async function submitAttendance() {
    if (!employeeId) return;
    setSaving(true);
    setMessage("");

    try {
      if (openEntry) {
        await attendanceService.checkOut(employeeId);
        setMessageTone("success");
        setMessage("تم تسجيل الانصراف");
      } else {
        const settings = await attendanceService.getSettings();
        if (settings.check_in_latitude !== null && settings.check_in_longitude !== null) {
          if (!navigator.geolocation) {
            throw new Error("المتصفح لا يدعم تحديد الموقع");
          }

          const position = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
          });
          const distance = getDistanceMeters(
            {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            },
            {
              latitude: settings.check_in_latitude,
              longitude: settings.check_in_longitude,
            },
          );

          if (distance > settings.check_in_radius_meters) {
            throw new Error("أنت خارج نطاق موقع التحضير");
          }
        }

        await attendanceService.checkIn(employeeId);
        setMessageTone("success");
        setMessage("تم تسجيل الحضور");
      }

      await loadEntries();
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر تنفيذ العملية");
    } finally {
      setSaving(false);
    }
  }

  function showMessage(tone: "success" | "error", nextMessage: string) {
    setMessageTone(tone);
    setMessage(nextMessage);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadEntries();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadEntries]);

  return (
    <Card className="grid gap-4">
      {loading ? (
        <div className="grid min-h-32 place-items-center">
          <Spinner />
        </div>
      ) : (
      <>
      <div className="grid gap-4">
        <CardTitle>الحضور والانصراف</CardTitle>
        <div className="grid gap-2 sm:flex sm:justify-center">
          <Button className="w-full max-w-52" disabled={!employeeId || loading || saving} onClick={submitAttendance}>
            {openEntry ? "تسجيل الانصراف" : "تسجيل الحضور"}
          </Button>
          <Button className="w-full max-w-52" variant="secondary" disabled={!employeeId || loading || saving} onClick={() => setPermissionOpen(true)}>
            استئذان
          </Button>
        </div>
      </div>

      {!employeeId ? <Alert tone="warning">أدخل معرف الموظف لتفعيل التسجيل.</Alert> : null}
      {message ? <Alert tone={messageTone}>{message}</Alert> : null}
      <AttendancePermissionModal employeeId={employeeId} open={permissionOpen} onClose={() => setPermissionOpen(false)} onSaved={loadEntries} onMessage={showMessage} />
      </>
      )}
    </Card>
  );
}
