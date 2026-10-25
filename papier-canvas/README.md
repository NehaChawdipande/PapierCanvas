This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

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

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

## Canvas features

- Drag on an empty canvas area with **Select area** active to marquee-select multiple objects. Drag a selected object to move the selection together.
- Zoom with the mouse wheel over the canvas or use the zoom slider, plus/minus controls, and **Fit**. At higher zoom levels, use the canvas area's scrollbars to pan; wheel zoom stays centered under the pointer.
- Drag the rotation handle above a selected object to rotate it. Images, notes, stickers, and date cards can also be rotated with the Konva transform handle.
- Print-ready postcard presets include 4 × 6 in and 5 × 7 in, in portrait and landscape, rendered at 300 DPI.
- Add a date card and use **Add to Google Calendar** in its settings to open a prefilled Google Calendar event. The event is not saved until confirmed in Google Calendar.
- Emoji stickers use Twemoji SVG artwork from the jsDelivr CDN. The artwork is licensed under [CC BY 4.0](https://github.com/twitter/twemoji/blob/master/LICENSE-GRAPHICS); attribution is shown in the sticker sidebar. An internet connection is needed to load the artwork.
- The **Hand-drawn icons** accordion uses PNG assets from `public/coffee-icons` and `public/slow-home-icon-art`; add new artwork to the corresponding list in `src/components/canvas/handDrawnIcons.ts`. The picker requires visible credit, **“Artwork by Neha Chawdipande,”** for personal-project use and prohibits redistribution or commercial use without written permission. Because files in `public` are directly accessible, this notice communicates the terms but does not technically prevent downloading or unauthorized use.

- The top-bar music player starts with **Lofi Loop**, an original background track created by the app's creator in BandLab, followed by three Kevin MacLeod tracks under CC BY 4.0. Track credits are shown in the player; source URLs and full credits are listed in `public/music/README.md`. Press Play to start; browsers block reliable autoplay before user interaction. Tracks advance automatically at the end, and previous/next controls are available.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
