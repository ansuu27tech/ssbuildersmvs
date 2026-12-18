# SS BUILDERS MVS

Welcome to the official website repository for **SS BUILDERS MVS**, a premium construction and building services company based in Melvisharam, Tamil Nadu.

## 🚀 Live Demo
**[Visit the Live Website](https://www.ssbuildersmvs.com)**

## 🌟 Overview
SS BUILDERS MVS is dedicated to delivering high-quality residential and commercial construction projects. This website showcases our portfolio, services, materials, and the transparent process we follow to build dreams into reality. 

The website features a modern, cinematic design with smooth scroll animations, immersive 3D elements, and a responsive layout tailored for all devices.

## 🛠️ Technologies Used
- **Frontend Core:** HTML5, CSS3, Vanilla JavaScript
- **Animations:** [GSAP (GreenSock Animation Platform)](https://greensock.com/gsap/) with ScrollTrigger for high-performance scroll animations
- **Responsive Design:** CSS Grid, Flexbox, and Fluid Typography clamps
- **3D Graphics (optional modules):** WebGL/Canvas for immersive visual sections
- **Hosting / Deployment:** [Vercel](https://vercel.com/)

## 📂 Project Structure
- `index.html` - The cinematic home page, contact form and cost estimator
- `gallery.html` - Portfolio of completed and ongoing projects
- `kitchen.html` - Scroll-driven modular kitchen showcase (frames in `1000211928_frames/`)
- `materials.html` - Materials and brands we build with
- `privacy.html`, `terms.html`, `disclaimer.html` - Legal pages, linked from every footer
- `404.html` - Not-found page
- `/css` - Stylesheets (`style.css`, `sections-v2.css`, `hero-cinematic.css`, `animations.css`, `pages.css`, `kitchen-experience.css`, `mobile-perf.css`). `site-polish.css` loads last on every page and holds fixes, mobile refinements, the footer credit and legal-page styles.
- `/js` - Scripts (`main.js` boots everything; `animations.js`, `components.js`, `pages.js`, `hero-cinematic.js`, `kitchen-sequence.js`, `map-v2.js`, plus 3D modules)
- `/images`, `/assets` - Visual assets. Large photos are served as `.webp`.
- `vercel.json` - Security headers, caching and redirects
- `sitemap.xml`, `robots.txt`, `0b89e875691f4a47a16e25dc98276f7c.txt` - Search engine files (the last is the public IndexNow key; it must stay)

## 📱 Features
- **Cinematic Hero Sections:** Engaging first impressions with dynamic scrolling effects.
- **Interactive Lightbox Gallery:** Seamlessly view project images in high resolution on both desktop and mobile.
- **Fluid Responsiveness:** Adapts beautifully from ultra-wide monitors down to narrow mobile screens without layout breaks.
- **Performance Optimized:** Carefully managed scroll observers and guard clauses to ensure animations only run when in view and relevant.

## 💻 Local Development
To run this project locally, you don't need any complex build tools. You can serve the files directly using any local web server.

1. Clone the repository:
   ```bash
   git clone https://github.com/ansuu27tech/ssbuildersmvs.git
   ```
2. Navigate to the project directory:
   ```bash
   cd ssbuildersmvs
   ```
3. Use a local server to run the project. For example, if you have Python installed:
   ```bash
   python -m http.server 8000
   ```
   Or using Node.js (`serve`):
   ```bash
   npx serve .
   ```
4. Open your browser and go to `http://localhost:8000` or the provided local URL.

## 🚀 Deployment
This project is configured for seamless deployment on **Vercel**. 
Any pushes to the `main` branch will automatically trigger a production deployment.

To deploy manually via Vercel CLI:
```bash
npx vercel --prod
```

## 🔒 Security & Secrets
- **No secrets belong in this repository.** It is public. The site is fully static and needs no API keys.
- `.gitignore` blocks `.env` files, keys, certificates, credentials, editor folders and archives. Check `git status` before every commit.
- `.vercelignore` keeps build scripts, logs and `package.json` off the live site.
- A Content Security Policy is set in **both** `vercel.json` and a `<meta>` tag on each page. If you add a new outside script, font or embed, add its domain to both, or it will be blocked.
- Every CDN script has an `integrity` (SRI) hash. When you change a library version, update its hash, for example:
  ```bash
  curl -s <script-url> | openssl dgst -sha384 -binary | openssl base64 -A
  ```
- No inline `<script>` blocks (the CSP forbids them). Put code in `/js`.

## ✉️ Contact Form
The form posts to [FormSubmit](https://formsubmit.co) (`formsubmit.co/ajax/…`). The first submission sends an activation email to the receiving inbox, and enquiries arrive only after that link is clicked. If sending fails, visitors are offered WhatsApp with their details filled in.

## ✅ Before Pushing a Change
1. Test locally (see Local Development). Preview `*.vercel.app` URLs redirect to the live domain, so local testing is the only preview.
2. If you changed a CSS or JS file, bump the `?v=` number on its `<link>`/`<script>` tags in every page so visitors get the new file.
3. If you added a page, add it to `sitemap.xml` and update the `lastmod` dates.
4. Run `git status` and make sure only website files are listed.

## © License & Copyright
Designed and developed for SS BUILDERS MVS by **PIXELMINT STUDIO MVS**. All rights reserved.
