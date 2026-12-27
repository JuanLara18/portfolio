// Who the site is about, as search engines read it. Used by the app
// (components/common/SEO.jsx) and by the build (scripts/inject-blog-meta.js),
// so the page before and after JavaScript says the same.
//
// No imports here: Node loads this file directly during the build.

export const SITE_URL = 'https://juanlara18.github.io/portfolio';
export const SITE_NAME = 'Juan Lara';
export const PERSON_ID = `${SITE_URL}/#person`;

export const FULL_NAME = 'Juan David Lara Camacho';

// Forms of the name people search for. Only real ones: this is not a keyword list.
export const ALTERNATE_NAMES = [
  FULL_NAME,
  'Juan David Lara',
  'Juan Lara Camacho',
  'Juan D. Lara',
  'JuanLara18',
];

// Profiles that belong to the same person. Add ORCID, Scholar or X when they exist.
export const SAME_AS = [
  'https://github.com/JuanLara18',
  'https://www.linkedin.com/in/julara/',
];

export const HOME_DESCRIPTION =
  'Juan Lara, Applied AI Engineer in Bogotá, Colombia. I build governed agentic systems, ' +
  'connected to the platforms, knowledge and data a business runs on.';

export const ABOUT_TITLE = `${FULL_NAME} · Applied AI Engineer`;
export const ABOUT_DESCRIPTION =
  `${FULL_NAME} (Juan Lara), Applied AI Engineer at Davivienda in Bogotá, Colombia. ` +
  'Background in mathematics and computer science. Previously at Falabella, GenomAI, Harvard and Ipsos.';

export const PROJECTS_DESCRIPTION =
  'Open-source projects by Juan Lara: text classification with language models, local transcription, ' +
  'agent simulation and developer tools.';

export const PERSON_SCHEMA = {
  '@type': 'Person',
  '@id': PERSON_ID,
  name: SITE_NAME,
  alternateName: ALTERNATE_NAMES,
  givenName: 'Juan David',
  familyName: 'Lara Camacho',
  url: `${SITE_URL}/about/`,
  image: `${SITE_URL}/images/Profile.jpeg`,
  jobTitle: 'Applied AI Engineer',
  description: ABOUT_DESCRIPTION,
  worksFor: { '@type': 'Organization', name: 'Davivienda' },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Universidad Nacional de Colombia' },
  knowsAbout: [
    'Agentic systems',
    'Retrieval-augmented generation',
    'Large language models',
    'Knowledge graphs',
    'Machine learning',
  ],
  sameAs: SAME_AS,
};

// Post dates are publication slots and can be in the future. Search engines
// only get the ones that have already passed.
export function pastDate(value, now = new Date()) {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) && d <= now ? value : undefined;
}

// Structured data for a page that is not a post. `path` is relative to the site root.
export function pageSchema({ path, title, description }) {
  const url = path ? `${SITE_URL}/${path}/` : `${SITE_URL}/`;
  const website = {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: SITE_NAME,
    alternateName: FULL_NAME,
    url: `${SITE_URL}/`,
    inLanguage: 'en',
    publisher: { '@id': PERSON_ID },
  };
  if (!path) {
    return { '@context': 'https://schema.org', '@graph': [{ ...website, description }, PERSON_SCHEMA] };
  }
  if (path === 'about') {
    return {
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      '@id': `${url}#page`,
      url,
      name: title,
      description,
      inLanguage: 'en',
      isPartOf: { '@id': website['@id'] },
      mainEntity: PERSON_SCHEMA,
    };
  }
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${url}#page`,
    url,
    name: title,
    description,
    inLanguage: 'en',
    isPartOf: website,
    author: PERSON_SCHEMA,
  };
}
