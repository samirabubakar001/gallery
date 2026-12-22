import './globals.css';
import { Fraunces, Hanken_Grotesk } from 'next/font/google';
import Nav from '../components/Nav';
import { getSettings } from '../lib/data';
const serif = Fraunces({ subsets: ['latin'], variable: '--serif' });
const sans = Hanken_Grotesk({ subsets: ['latin'], variable: '--sans' });
export const revalidate = 10;
export async function generateMetadata() {
  const s = await getSettings();
  const n = s.site_name || 'Sameer';
  return { title: `${n} — Gallery`, description: s.tagline || `Photos and videos by ${n}` };
}
export default async function Root({ children }) {
  const s = await getSettings();
  const name = s.site_name || 'Sameer';
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body>
        <Nav name={name} />
        {children}
        <footer className="foot">© {new Date().getFullYear()} {name}</footer>
      </body>
    </html>
  );
}
