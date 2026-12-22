import Gallery from '../../components/Gallery';
import { getCategories, getMedia } from '../../lib/data';
export const revalidate = 10;
export const metadata = { title: 'Photos' };
export default async function Page() {
  const [cats, items] = await Promise.all([getCategories('photo'), getMedia('photo')]);
  return (
    <main className="wrap">
      <h1 className="h1">Photos</h1>
      <Gallery items={items} cats={cats} filters />
    </main>
  );
}
