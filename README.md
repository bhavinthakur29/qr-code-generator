# QR Studio

A free, browser-based QR code generator with real-time preview. Built by [TekSquad](https://teksquad.tech/).

**Live Demo:** [teksquad.tech](https://teksquad.tech/)

## Features

- **6 Content Types** — URL, Text, Email, Phone, WiFi, vCard
- **Live Preview** — QR code updates instantly as you type
- **Custom Colors** — Pick any foreground and background color with one-click swap
- **Center Logo** — Upload an image to overlay in the center of the QR code
- **Error Correction** — Choose from 4 levels (L/M/Q/H). Use High when adding a logo
- **Adjustable Size** — Export from 128px to 1024px
- **Adjustable Margin** — 0 to 10 modules of quiet zone
- **Download as PNG** — High-resolution export
- **Copy to Clipboard** — Paste directly into messages or documents
- **Dark Mode** — Toggle between light and dark themes
- **Responsive** — Works on desktop, tablet, and mobile

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18 or higher
- npm (comes with Node)

### Install

```bash
git clone https://github.com/YOUR_USERNAME/qr-code-generator.git
cd qr-code-generator
npm install
```

### Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build for Production

```bash
npm run build
```

Output goes to the `dist/` folder.

### Preview Production Build

```bash
npm run preview
```

## Deploy to Netlify

1. Push this repo to GitHub
2. Log in to [Netlify](https://app.netlify.com)
3. Click **"Add new site" > "Import an existing project"**
4. Select your GitHub repo
5. Build settings are auto-detected from `netlify.toml` — no manual config needed
6. Click **Deploy**

## Content Types

| Tab | Input | Output Format |
|-----|-------|---------------|
| **URL** | Website link | `https://example.com` |
| **Text** | Any free text | Plain text |
| **Email** | Email address + optional subject | `mailto:you@example.com?subject=Hello` |
| **Phone** | Phone number | `tel:+1234567890` |
| **WiFi** | SSID, password, encryption | `WIFI:T:WPA;S:MyNetwork;P:pass;;` |
| **vCard** | Name, phone, email, org, website | vCard 3.0 format |

## Tech Stack

- [React](https://react.dev/) 19
- [Vite](https://vite.dev/) 6
- [Tailwind CSS](https://tailwindcss.com/) 4
- [qrcode.react](https://github.com/zpao/qrcode.react)
- [Radix UI](https://www.radix-ui.com/) primitives
- [Lucide](https://lucide.dev/) icons

## License

MIT

---

Built with care by [TekSquad](https://teksquad.tech/).
