import Link from 'next/link';
export default function Nav({ name }) {
  return (
    <header className="nav">
      <Link href="/" className="logo">{name}</Link>
      <nav>
        <Link href="/photos">Photos</Link>
        <Link href="/videos">Videos</Link>
        <Link href="/#about">About</Link>
        <Link href="/#contact">Contact</Link>
      </nav>
    </header>
  );
}
