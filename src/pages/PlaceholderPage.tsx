import { Link } from 'react-router-dom';
import { useMuseumStore } from '@/store/useMuseumStore';

export function PlaceholderPage({
  titleFr,
  titleEn,
  descFr,
  descEn,
}: {
  titleFr: string;
  titleEn: string;
  descFr: string;
  descEn: string;
}) {
  const lang = useMuseumStore((s) => s.a11y.language);
  return (
    <section className="card">
      <h1>{lang === 'fr' ? titleFr : titleEn}</h1>
      <p>{lang === 'fr' ? descFr : descEn}</p>
      <Link to="/" className="btn btn-primary">
        {lang === 'fr' ? 'Retour au Grand Hall' : 'Back to Grand Hall'}
      </Link>
    </section>
  );
}
