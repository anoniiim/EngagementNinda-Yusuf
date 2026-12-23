import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import QRCode from 'qrcode';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const indexPath = path.join(__dirname, 'index.html');

app.disable('x-powered-by');

app.get('/api/qr', async (req, res) => {
  const rawCode = typeof req.query.code === 'string' ? req.query.code.trim() : '';
  if (!/^(?:ENG|TJG)-2027-[A-Z0-9]{4,8}$/i.test(rawCode)) {
    return res.status(400).json({ error: 'Kode undangan tidak valid' });
  }

  try {
    const svg = await QRCode.toString(rawCode.toUpperCase(), {
      type: 'svg',
      margin: 1,
      width: 240,
      color: {
        dark: '#2B090C',
        light: '#F7F1E6',
      },
    });
    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.send(svg);
  } catch {
    return res.status(500).json({ error: 'Gagal membuat QR code' });
  }
});

app.use(express.static(path.join(__dirname, 'public'), { dotfiles: 'ignore' }));
app.use('/public', express.static(path.join(__dirname, 'public'), { dotfiles: 'ignore' }));

app.get('/', (_req, res) => {
  res.sendFile(indexPath);
});

app.use((req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD') {
    return res.sendFile(indexPath);
  }
  return next();
});

app.listen(PORT, HOST, () => {
  console.log(`Server running at http://${HOST}:${PORT}`);
});
