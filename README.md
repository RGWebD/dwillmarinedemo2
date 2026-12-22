# D.Will Marine website

Demo site for D.Will Marine LLC by RGWebD. Live at https://rgwebd.github.io/dwillmarinedemo2/

GitHub Pages serves the `docs/` folder on `main`. To update the live demo, run `npm run build:github`, then commit and push.

For the real domain, `npm run build` writes `dist/`, which can be uploaded to any host (Netlify, Cloudflare Pages, Vercel, plain hosting).

## Build

```bash
npm install
npm run build
npm run dev
```

`npm run dev` builds and serves it at http://localhost:4173. Add `-- --images` to `npm run build` after changing anything in `src/render/` or the logo.

## Where things live

| To change | Edit |
| --- | --- |
| Phone, email, license, reviews, FAQs, opening hours, photo descriptions | `src/data.mjs` |
| The five service pages | `src/services.mjs` |
| The service-area pages | `src/areas.mjs` |
| Page layout, homepage copy, permit guide, SEO markup | `build.mjs` |
| Colors, type, spacing | `src/style.css` |
| Boards, deck, lake shapes, page header clips | `src/theme/` |
| Fonts (Sansita One, National Park) | `src/fonts/` |
| The 3D dock and lake | `src/js/dock3d.js` |
| Scroll story, designer, form | `src/js/main.js` |

## Before launch

1. **Connect the estimate form.** Build with a form or CRM address that accepts a JSON POST:

   ```bash
   FORM_ENDPOINT=https://your-form-url npm run build
   ```

   Without it, the form opens the visitor's own email app with the message filled in, so leads depend on them pressing send.
2. **Check the domain.** `npm run build` points canonical links, the sitemap and structured data at `https://www.dwillmarine.com` (`SITE` in `src/data.mjs`). The GitHub demo uses its own address.
3. **Redirect old addresses** to the matching new pages.
4. **Point the Google Business Profile** website link at the new site, then submit `/sitemap.xml` in Google Search Console and Bing Webmaster Tools.

## Facts to keep current

- Opening hours are blank because none are posted anywhere official. Once confirmed, fill in `hours` in `src/data.mjs` and match them on the Google Business Profile.
- The service-area pages quote county and state rules checked on December 22, 2026. The Keystone Heights page also mentions lake levels and the Black Creek project, which will change.
- Lake shorelines come from US Census Bureau and USGS maps.
- The review count and rating are dated in `src/data.mjs`. Update them together with the date.
- The permit guide was checked against the 2026 Florida Statutes on December 21, 2026. Recheck it every year.
- Review and rating markup is left out of the structured data on purpose. Google doesn't allow a business to mark up reviews of itself on its own site.
