const express = require('express');
const path = require('path');
const app = express();
const PORT = 3000;

// قراءة مسار المجلد الخارجي الذي يرسله بايثون، أو المجلد المحلي كاحتياط
const publicDir = process.env.PUBLIC_DIR || path.join(__dirname, 'public');

app.use(express.json());
app.use(express.static(publicDir));

// في نهاية ملف server.js
app.listen(3000, '127.0.0.1', () => {
    console.log('Server running locally only');
});

