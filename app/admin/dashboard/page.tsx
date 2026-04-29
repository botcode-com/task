"use client";

import { useEffect, useState } from "react";

type AppointmentRow = {
  id: string;
  status: string;
  patients?: {
    name: string;
  };
  doctors?: {
    name: string;
  };
  slots?: {
    start_time: string;
  };
};

export default function AdminDashboard() {
  const [rows, setRows] = useState<AppointmentRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ok = localStorage.getItem("adminLoggedIn");

    if (ok !== "true") {
      window.location.href = "/admin/login";
      return;
    }

    loadAppointments();
  }, []);

  async function loadAppointments() {
    try {
      const res = await fetch("/api/admin/appointments");
      const data = await res.json();

      setRows(data || []);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem("adminLoggedIn");
    window.location.href = "/";
  }

  return (
    <main className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold">All Appointments</h1>

          <button
            onClick={handleLogout}
            className="rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700"
          >
            Logout
          </button>
        </div>

        {loading ? (
          <p>Loading...</p>
        ) : (
          <table className="w-full border bg-white text-sm">
            <thead>
              <tr className="bg-gray-100">
                <th className="border p-2">Patient</th>
                <th className="border p-2">Doctor</th>
                <th className="border p-2">Slot</th>
                <th className="border p-2">Status</th>
              </tr>
            </thead>

            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-4 text-center">
                    No appointments found
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id}>
                    <td className="border p-2">{row.patients?.name}</td>
                    <td className="border p-2">{row.doctors?.name}</td>
                    <td className="border p-2">{row.slots?.start_time}</td>
                    <td className="border p-2">{row.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}