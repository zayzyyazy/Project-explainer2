import Link from "next/link";

export default function HomePage() {
  return (
    <main>
      <h1>BookEasy — appointments without the back-and-forth</h1>
      <p>For freelancers and small clinics who lose hours to scheduling email.</p>
      <Link href="/dashboard">Go to dashboard</Link>
      <Link href="/pricing">Pricing</Link>
    </main>
  );
}
