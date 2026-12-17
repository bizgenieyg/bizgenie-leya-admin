import type { Metadata } from 'next';
import Link from 'next/link';
import { privacyLanguage, privacyPolicy } from '@/lib/privacy-policy';

export const metadata: Metadata = { title: 'Leya — Privacy Policy' };

export default function PrivacyPage({ searchParams }: { searchParams: { lang?: string | string[] } }) {
  const language = privacyLanguage(searchParams.lang);
  const policy = privacyPolicy[language];
  return <main className="public-page privacy-page" lang={language} dir={language === 'he' ? 'rtl' : 'ltr'}>
    <header className="public-head">
      <Link className="brand" href="/login"><span className="brand-mark">L</span><span>Leya</span></Link>
      <nav className="privacy-languages" aria-label="Language / שפה / Язык">
        {([['en', 'English'], ['he', 'עברית'], ['ru', 'Русский']] as const).map(([code, label]) =>
          <Link key={code} href={`/privacy?lang=${code}`} lang={code} hrefLang={code} aria-current={language === code ? 'page' : undefined}>{label}</Link>)}
      </nav>
    </header>
    <article className="public-card privacy-card">
      <h1>{policy.title}</h1>
      <p className="privacy-updated">{policy.updated}</p>
      <p>{policy.intro}</p>
      {policy.sections.map(section => <section key={section.title}>
        <h2>{section.title}</h2>
        {section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
      </section>)}
    </article>
  </main>;
}
