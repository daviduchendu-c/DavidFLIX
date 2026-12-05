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

// Landing-page search for signed-out visitors: a few results, no history,
// and a simple per-IP limit so the public route can't drain the TMDB quota.
const PREVIEW_TYPES = new Set(['movie', 'tv', 'person']);
const PREVIEW_LIMIT = 40; // requests per IP per minute
const previewHits = new Map();

function overPreviewLimit(ip) {
    const now = Date.now();
    const entry = previewHits.get(ip);
    if (!entry || now - entry.start > 60_000) {
        previewHits.set(ip, { start: now, count: 1 });
        if (previewHits.size > 5000) previewHits.clear();
        return false;
    }
    entry.count += 1;
    return entry.count > PREVIEW_LIMIT;
}

export async function searchPreview(req, res) {
    const { type } = req.params;
    const query = String(req.params.query || '').trim().slice(0, 100);
    if (!PREVIEW_TYPES.has(type) || !query) {
        return res.status(400).json({ success: false, message: 'Invalid search' });
    }
    if (overPreviewLimit(req.ip)) {
        return res.status(429).json({ success: false, message: 'Too many searches, slow down a little' });
    }
    try {
        const data = await fetchfromTMDB(
            `https://api.themoviedb.org/3/search/${type}?query=${encodeURIComponent(query)}&include_adult=false&language=en-US&page=1`
        );
        const content = data.results
            .filter((item) => item.poster_path || item.profile_path)
            .slice(0, 6)
            .map((item) => ({
                id: item.id,
                title: item.title || item.name,
                image: item.poster_path || item.profile_path,
                year: (item.release_date || item.first_air_date || '').split('-')[0],
                department: item.known_for_department,
            }));
        res.json({ success: true, content });
    } catch (error) {
        console.error('Error in search preview:', error.message);
        res.status(500).json({ success: false, message: 'Internal Server Error' });
    }
}
