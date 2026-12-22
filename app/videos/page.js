import Gallery from '../../components/Gallery';
import { getCategories, getMedia } from '../../lib/data';
export const revalidate = 10;
export const metadata = { title: 'Videos' };
export default async function Page() {
  const [cats, items] = await Promise.all([getCategories('video'), getMedia('video')]);
  return (
    <main className="wrap">
      <h1 className="h1">Videos</h1>
      <Gallery items={items} cats={cats} filters />
    </main>
  );
}
