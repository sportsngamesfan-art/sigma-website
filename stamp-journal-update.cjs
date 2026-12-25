const fs = require('node:fs');
const page = 'src/journey.html';
const html = fs.readFileSync(page, 'utf8');
const marker = '__SIGMA_UPDATED_DATE__';
if (html.split(marker).length !== 2) throw new Error('Expected one journal date marker');
const date = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'long', timeZone: 'Asia/Kolkata'
}).format(new Date());
fs.writeFileSync(page, html.replace(marker, date));
