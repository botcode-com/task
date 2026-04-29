"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Appointment = {
  id: string;
  status: "active" | "done" | "cancelled";
  created_at: string;
  patients: { name: string; email: string };
  doctors: { name: string; specialty: string };
  slots: { start_time: string; end_time: string };
};

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getStatusColor(status: string) {
  switch (status) {
    case "active":
      return "bg-blue-100 text-blue-700";
    case "done":
      return "bg-green-100 text-green-700";
    case "cancelled":
      return "bg-red-100 text-red-700";
    default:
      return "bg-gray-100 text-gray-700";
  }
}

export default function AdminDashboard() {
  const router = useRouter();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [adminEmail, setAdminEmail] = useState("");

  useEffect(() => {
    async function load() {
      try {
        // Verify session via API (server-side verified)
        const sessionRes = await fetch("/api/admin/verify-session");
        if (!sessionRes.ok) {
          router.push("/admin/login");
          return;
        }

        const sessionData = await sessionRes.json();
        setAdminEmail(sessionData.email);

        // Fetch all appointments
        const { data: apptData, error } = await supabase
          .from("appointments")
          .select(
            "id, status, created_at, patients(name, email), doctors(name, specialty), slots(start_time, end_time)"
          )
          .order("created_at", { ascending: false });

        if (!error) {
          setAppointments((apptData as Appointment[]) ?? []);
        }
      } catch (err) {
        router.push("/admin/login");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [router]);

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-gray-500">Loading...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Admin Dashboard</h1>
            <p className="text-sm text-gray-500">Logged in as: {adminEmail}</p>
          </div>
          <button
            onClick={handleLogout}
            className="rounded-lg border px-4 py-2 text-sm text-gray-600 hover:bg-gray-100"
          >
            Logout
          </button>
        </div>

        <section>
          <h2 className="mb-3 text-lg font-semibold">All Appointments</h2>
          {appointments.length === 0 ? (
            <p className="text-sm text-gray-500">No appointments found.</p>
          ) : (
            <div className="overflow-hidden rounded-xl border bg-white">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-left text-gray-600">
                  <tr>
                    <th className="px-4 py-3 font-medium">Patient</th>
                    <th className="px-4 py-3 font-medium">Doctor</th>
                    <th className="px-4 py-3 font-medium">Specialty</th>
                    <th className="px-4 py-3 font-medium">Date & Time</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Booked On</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {appointments.map((appt) => (
                    <tr key={appt.id}>
                      <td className="px-4 py-3">
                        <div className="font-medium">{appt.patients?.name}</div>
                        <div className="text-xs text-gray-500">
                          {appt.patients?.email}
                        </div>
                      </td>
                      <td className="px-4 py-3">{appt.doctors?.name}</td>
                      <td className="px-4 py-3 text-gray-500">
                        {appt.doctors?.specialty}
                      </td>
                      <td className="px-4 py-3">
                        {formatDateTime(appt.slots?.start_time)} —{" "}
                        {new Date(appt.slots?.end_time).toLocaleTimeString(
                          "en-IN",
                          { timeStyle: "short" }
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${getStatusColor(
                            appt.status
                          )}`}
                        >
                          {appt.status.charAt(0).toUpperCase() +
                            appt.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {formatDateTime(appt.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
