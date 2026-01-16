# Geo Camera - Progressive Web App

A mobile Progressive Web App (PWA) for taking photos with automatic geolocation and timestamp watermarks. Built with Next.js, TypeScript, and Tailwind CSS.

## Features

- 📷 **Camera Access**: Take photos directly from your mobile device's camera
- 📍 **Geolocation**: Automatically captures and displays location information
- 🕐 **Timestamp**: Adds date and time to every photo
- 💧 **Watermark**: Automatically adds location and timestamp watermark to photos
- 📱 **PWA Support**: Installable as a Progressive Web App on mobile devices
- 🌐 **Offline Support**: Service worker for offline functionality

## Getting Started

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## PWA Setup

### Icons

To complete the PWA setup, you need to add app icons. Create the following files in the `public` folder:

- `icon-192.png` (192x192 pixels)
- `icon-512.png` (512x512 pixels)

You can use any image editor or online tool to create these icons. The icons will be used when users install the app on their devices.

### Permissions

The app requires the following permissions:
- **Camera**: To take photos
- **Geolocation**: To capture location data

When you first use the app, your browser will prompt you to grant these permissions.

## Usage

1. Open the app on a mobile device (or use browser dev tools with mobile emulation)
2. Click "Start Camera" to begin
3. Grant camera and location permissions when prompted
4. Point your camera and click "Capture" to take a photo
5. The app will automatically:
   - Capture your current location
   - Add a watermark with location and timestamp
   - Display the watermarked photo
6. Download the photo or take another one

## Technical Details

- **Geolocation**: Uses browser's Geolocation API and OpenStreetMap Nominatim for reverse geocoding
- **Watermark**: Canvas API is used to draw location and timestamp on images
- **Camera**: MediaDevices API for camera access
- **PWA**: Service worker and manifest.json for offline support and installability

## Project Structure

- `app/widgets/CameraWidget/` - Main camera widget component
- `app/utils/geolocation.ts` - Geolocation utilities
- `app/utils/watermark.ts` - Watermarking utilities
- `public/manifest.json` - PWA manifest
- `public/sw.js` - Service worker

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
