import Link from "next/link";

export function Header() {
  return (
    <header className="site-header">
      <div>
        <p className="eyebrow">Crush Athletics</p>
        <Link href="/" className="brand">
          Field Scheduling
        </Link>
      </div>
      <nav className="site-nav">
        <Link href="/">Public Calendar</Link>
        <Link href="/admin">Admin</Link>
      </nav>
    </header>
  );
}
