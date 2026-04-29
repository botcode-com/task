"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Appointment = {
  id: string;
  status: "active" | "done" | "cancelled";
  created_at: string;
  doctors: { name: string; specialty: string };
  patients: { name: string };
  slots: { start_time: string; end_time: string };
};

export default function AdminDashboard() {
  const router = useRouter();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // ✅ Check admin login
    const isAdmin = localStorage.getItem("admin");
    if (!isAdmin) {
      router.push("/admin/login");
      return;
    }

    async function load() {
      const { data } = await supabase
        .from("appointments")
        .select(`
          id,
          status,
          created_at,
          doctors(name, specialty),
          patients(name),
          slots(start_time, end_time)
        `)
        .order("created_at", { ascending: false });

      setAppointments((data as any) ?? []);
      setLoading(false);
    }

    load();
  }, [router]);

  function formatDateTime(iso: string) {
    return new Date(iso).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>

      <button
  onClick={() => {
    localStorage.removeItem("admin");
    router.push("/admin/login");
  }}
  className="mb-4 bg-red-500 text-white px-4 py-2 rounded"
>
  Logout
</button>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-3 text-left">Doctor</th>
                <th className="px-4 py-3 text-left">Patient</th>
                <th className="px-4 py-3 text-left">Slot</th>
                <th className="px-4 py-3 text-left">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y">
              {appointments.map((appt) => (
                <tr key={appt.id}>
                  <td className="px-4 py-3">
                    {appt.doctors?.name || "Unknown"}
                    <div className="text-xs text-gray-500">
                      {appt.doctors?.specialty}
                    </div>
                  </td>

                  <td className="px-4 py-3">
                    {appt.patients?.name || "Unknown"}
                  </td>

                  <td className="px-4 py-3">
                    {formatDateTime(appt.slots?.start_time)}
                  </td>

                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-medium ${
                        appt.status === "active"
                          ? "bg-blue-100 text-blue-700"
                          : appt.status === "done"
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {appt.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}