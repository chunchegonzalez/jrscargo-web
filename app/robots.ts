import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/portal/registro', '/portal/login'],
      disallow: ['/api/', '/admin/', '/portal/', '/dashboard', '/estado-cuenta/', '/pruebaweb'],
    },
    sitemap: 'https://www.jrscargocr.com/sitemap.xml',
  };
}
