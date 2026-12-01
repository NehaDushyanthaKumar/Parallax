import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SECTIONS, articlePath, getArticles } from '../lib/site';

// Lists every public page for search engines. New articles, events, writers and
// committee members are added automatically on each build.

// Placeholder and utility pages that should not appear in search results.
const EXCLUDE = ['/404/', '/coming-soon/', '/search/', '/about/team/committee-member/'];

// Fixed pages: every .astro file in src/pages except dynamic [param] routes.
const staticPaths = Object.keys(import.meta.glob('./**/*.astro'))
  .filter((file) => !file.includes('['))
  .map((file) => '/' + file.replace(/^\.\//, '').replace(/\.astro$/, '').replace(/(^|\/)index$/, '') + '/')
  .map((path) => path.replace(/\/+/g, '/'));

export const GET: APIRoute = async ({ site }) => {
  const [articles, events, writers, committee] = await Promise.all([
    getArticles(),
    getCollection('events'),
    getCollection('writers'),
    getCollection('committee'),
  ]);

  const paths = [
    ...staticPaths,
    ...SECTIONS.map((s) => `/articles/${s.toLowerCase()}/`),
    ...articles.map(articlePath),
    ...events.map((e) => `/events/${e.id}/`),
    ...writers.map((w) => `/about/writers/${w.id}/`),
    ...committee.map((m) => `/about/team/${m.id}/`),
  ].filter((p, i, all) => !EXCLUDE.includes(p) && all.indexOf(p) === i);

  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const urls = paths
    .sort()
    .map((p) => `  <url><loc>${new URL(base + p, site).href}</loc></url>`)
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
};
