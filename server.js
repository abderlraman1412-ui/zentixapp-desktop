const express = require('express');
const path = require('path');
const { execFile } = require('child_process');

const app = express();
const PORT = process.env.PORT || 3000;
const APP_SECRET = process.env.APP_SECRET;
const publicDir = process.env.PUBLIC_DIR || path.join(__dirname, 'public');

const searchCache = new Map();
const MAX_CACHE_SIZE = 500;

app.use(express.json());

// 1. وضع الحماية أولاً لحماية جميع المسارات بما فيها /api/search
app.use((req, res, next) => {
    if (!APP_SECRET) return next();

    if (req.query.token === APP_SECRET) {
        res.cookie('zentix_session', APP_SECRET, {
            httpOnly: true,
            sameSite: 'Strict'
        });
        return next();
    }

    const cookies = (req.headers.cookie || '').split(';');
    const isAuthenticated = cookies.some((cookie) => {
        const [name, ...rest] = cookie.trim().split('=');
        return name === 'zentix_session' && rest.join('=') === APP_SECRET;
    });

    if (isAuthenticated) {
        return next();
    }

    return res.status(403).send('<h1>403 Forbidden - Access only via Zentix App</h1>');
});

// 2. مسار البحث المحمي
app.get('/api/search', (req, res) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q : '';
    const query = rawQuery.trim().toLowerCase();

    if (!query) {
        return res.json({ items: [] });
    }

    if (searchCache.has(query)) {
        return res.json({ items: searchCache.get(query), cached: true });
    }

    const searchEnginePath = path.join(__dirname, 'search.exe');

    execFile(searchEnginePath, [query], { encoding: 'utf8', timeout: 7000 }, (error, stdout, stderr) => {
        if (error) {
            console.error('Search engine error:', stderr || error.message);
            return res.status(500).json({ error: 'فشل تشغيل محرك البحث' });
        }

        try {
            const items = JSON.parse(stdout.trim());
            if (Array.isArray(items) && items.length > 0) {
                if (searchCache.size >= MAX_CACHE_SIZE) {
                    const oldestKey = searchCache.keys().next().value;
                    searchCache.delete(oldestKey);
                }
                searchCache.set(query, items);
            }
            return res.json({ items: Array.isArray(items) ? items : [], cached: false });
        } catch (e) {
            console.error('JSON parse error:', e.message);
            return res.json({ items: [] });
        }
    });
});

// 3. الملفات الثابتة
app.use(express.static(publicDir));

app.listen(PORT, '127.0.0.1', () => {
    console.log(`Server running locally only on http://127.0.0.1:${PORT}`);
});
