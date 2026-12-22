// Map key art from Icy Veins' map guide banners, served from public/maps/.
// BASE_URL: the site's root path, should it ever be served under a sub-path again.
export const mapArt = (slug: string) => `${import.meta.env.BASE_URL}maps/${slug}.jpg`
