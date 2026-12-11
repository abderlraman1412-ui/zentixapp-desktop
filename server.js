const express = require('express');
const path = require('path');
const app = express();
const PORT = 3000;

// قراءة مسار المجلد الخارجي الذي يرسله بايثون، أو المجلد المحلي كاحتياط
const publicDir = process.env.PUBLIC_DIR || path.join(__dirname, 'public');

const APP_SECRET = process.env.APP_SECRET;

app.use((req, res, next) => {
    if (!APP_SECRET) return next(); // للسماح بالتشغيل أثناء التطوير العادي

    // إذا دخل بالمفتاح الصحيح لأول مرة، نحفظه في كوكي للجلسة
    if (req.query.token === APP_SECRET) {
        res.cookie('zentix_session', APP_SECRET, { httpOnly: true });
        return next();
    }
    // التحقق من الكوكي في باقي الصفحات والملفات
    if (req.headers.cookie && req.headers.cookie.includes(`zentix_session=${APP_SECRET}`)) {
        return next();
    }
    // منع أي متصفح خارجي مثل كروم
    return res.status(403).send('<h1>403 Forbidden - Access only via Zentix App</h1>');
});


app.use(express.json());
app.use(express.static(publicDir));

// في نهاية ملف server.js
app.listen(3000, '127.0.0.1', () => {
    console.log('Server running locally only');
});

