import { fetchfromTMDB } from '../services/tmdb.service.js';

// Posters for the signed-out landing page. Cached in memory for an hour so the
// landing page never hammers TMDB.
let showcaseCache = { at: 0, items: [] };
const SHOWCASE_TTL = 60 * 60 * 1000;

export async function getShowcase(req, res) {
    try {
        if (Date.now() - showcaseCache.at > SHOWCASE_TTL || showcaseCache.items.length === 0) {
            // Two pages of this week's trending titles: enough art for the landing globe.
            const pages = await Promise.all(
                [1, 2].map((page) =>
                    fetchfromTMDB(`https://api.themoviedb.org/3/trending/all/week?language=en-US&page=${page}`)
                )
            );
            showcaseCache = {
                at: Date.now(),
                items: pages
                    .flatMap((data) => data.results)
                    .filter((item) => item.backdrop_path && (item.media_type === 'movie' || item.media_type === 'tv'))
                    .slice(0, 32)
                    .map((item) => ({
                        id: item.id,
                        type: item.media_type,
                        title: item.title || item.name,
                        poster: item.poster_path,
                        backdrop: item.backdrop_path,
                    })),
            };
        }
        res.set('Cache-Control', 'public, max-age=600');
        res.json({ success: true, content: showcaseCache.items });
    } catch (error) {
        console.error('Error loading showcase:', error.message);
        res.status(500).json({ success: false, message: 'Internal Server Error' });
    }
}
