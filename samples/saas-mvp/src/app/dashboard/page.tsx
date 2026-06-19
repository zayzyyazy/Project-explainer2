"use client";

import { useState } from "react";

export default function DashboardPage() {
  const [bookings, setBookings] = useState([]);
  // TODO: fetch from /api/bookings
  return (
    <div>
      <h1>Your bookings</h1>
      <button type="button">New booking</button>
      {bookings.length === 0 && <p>No bookings yet — onboarding incomplete</p>}
    </div>
  );
}
