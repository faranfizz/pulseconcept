export function pageHead(title: string, description: string) {
  return { meta: [{ title }, { name: 'description', content: description }, { property: 'og:title', content: title }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { property: 'og:url', content: 'https://pulseconcept.vercel.app' }, { property: 'og:image', content: 'https://pulseconcept.vercel.app/og-image.jpg' }, { name: 'twitter:card', content: 'summary_large_image' }, { name: 'twitter:image', content: 'https://pulseconcept.vercel.app/og-image.jpg' }] };
}
