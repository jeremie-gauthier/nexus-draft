// Map key art from Icy Veins' map guide banners, served from public/maps/.
// BASE_URL: the site lives under /nexus-draft/ on GitHub Pages.
export const mapArt = (slug: string) => `${import.meta.env.BASE_URL}maps/${slug}.jpg`
