# HTTPS Setup for Local Development

Camera access requires a secure context (HTTPS or localhost). If you're accessing the app from a mobile device on your local network, you'll need to set up HTTPS.

## Option 1: Access via localhost on the same device (Easiest)

If testing on your computer:
- Simply use `http://localhost:3000` - this is considered secure by browsers

## Option 2: Use ngrok (Recommended for mobile testing)

1. Install ngrok: https://ngrok.com/download
2. Start your Next.js dev server:
   ```bash
   npm run dev
   ```
3. In another terminal, run:
   ```bash
   ngrok http 3000
   ```
4. Copy the HTTPS URL (e.g., `https://abc123.ngrok.io`)
5. Access this URL from your mobile device

## Option 3: Set up local HTTPS with mkcert

1. Install mkcert: https://github.com/FiloSottile/mkcert
2. Create local CA:
   ```bash
   mkcert -install
   ```
3. Create certificates:
   ```bash
   mkcert localhost 127.0.0.1 ::1
   ```
4. Create `server.js` in your project root:
   ```javascript
   const { createServer } = require('https');
   const { parse } = require('url');
   const next = require('next');
   const fs = require('fs');

   const dev = process.env.NODE_ENV !== 'production';
   const app = next({ dev });
   const handle = app.getRequestHandler();

   const httpsOptions = {
     key: fs.readFileSync('./localhost-key.pem'),
     cert: fs.readFileSync('./localhost.pem'),
   };

   app.prepare().then(() => {
     createServer(httpsOptions, (req, res) => {
       const parsedUrl = parse(req.url, true);
       handle(req, res, parsedUrl);
     }).listen(3000, (err) => {
       if (err) throw err;
       console.log('> Ready on https://localhost:3000');
     });
   });
   ```
5. Run:
   ```bash
   node server.js
   ```
6. Access `https://localhost:3000` or use your computer's local IP

## Option 4: Deploy to Vercel (Production-ready)

1. Push your code to GitHub
2. Import project on Vercel
3. Deploy - automatically gets HTTPS
4. Access your deployed app from any device

## Option 5: Use Next.js with custom HTTPS config

Update `next.config.ts`:

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // For HTTPS, you'll need to run Next.js through a proxy
  // Or use one of the methods above
};

export default nextConfig;
```

Then use a reverse proxy like Caddy or Traefik.

## Quick Mobile Testing Tip

The easiest way to test on mobile without HTTPS setup:
1. Use Chrome DevTools device emulation on desktop
2. Or use the same computer and access `http://localhost:3000`
3. For real device testing, use ngrok (Option 2) - it's the quickest

