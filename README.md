# nx7 website, dashboard and chat widget

## Pages

| Page | What's on it |
|---|---|
| `index.html` | Home: hero, live inbox, scroll-played story, automation flow, "try it on your business" playground, features, AI demo, pricing, FAQ |
| `features.html` | Automation flow, feature cards, AI demo, full feature list |
| `integrations.html` | Channels and apps (tap one for setup steps) + website widget designer that writes the embed code |
| `solutions.html` | Industry tabs with sample conversations (`#hvac`, `#clinic`, `#salon`, `#food`, `#realty`, `#shop`) |
| `pricing.html` | Monthly/yearly toggle, plans, plan finder slider, comparison table, add-ons, pricing FAQ |
| `work.html` | Built by one developer: about Joshua, 3D logo, facts, filterable real work, tools, contact |
| `ainex.html` | Ainexbot, ainexdev, ainexdigital tabs (`#ainexbot` etc.) + contact form |
| `resources.html` | Getting-started steps, demo video, full FAQ, contact form (`#contact`) |
| `login.html`, `signup.html` | Google sign-in (Supabase). Demo mode until connected |
| `app.html` | Client dashboard: trial + checklist, train your bot with live test chat, channels, widget code, leads, plan and billing, settings |

Shared files: `assets/site.css` (all styles), `assets/chrome.js` (nav + footer), `assets/site.js` (animations and interactive parts), `assets/auth.js` (sign-in), `assets/app.js` (dashboard), `nx7-widget.js` (chat bubble), `nx7-motion.js` (the animated story; the videos were filmed from it).

**Your real work** lives in `WORK` in `assets/site.js`. Put real screenshots in `assets/work/` and set `img: "assets/work/name.jpg"`; add `url` only once the client agrees. Replace the `J` in `#devPic` on `work.html` with `<img src="assets/joshua.jpg" alt="Joshua">`.

**3D:** `assets/three-scene.js` draws the chrome logo scenes (`<canvas data-3d="core">` and `data-3d="logo"`), loaded with the import map at the bottom of `index.html` and `work.html`.

**Edit once, changes everywhere:** plans and prices live in `PLANS` at the top of `assets/site.js`; menu and footer links in `assets/chrome.js`; Ainex links in `LINKS` in `assets/site.js`.

## 1. Put it live

Upload the whole folder to any static host (GitHub Pages, Netlify, Vercel or your own hosting). Keep the folder structure.

## 2. Turn on Google sign-in (same Supabase project as Ainexbot)

1. Supabase > SQL editor: run `supabase/schema.sql` once.
2. Supabase > Authentication > URL configuration: add `https://YOUR-NX7-DOMAIN/app.html` to Redirect URLs. Google is already enabled for Ainexbot.
3. Paste your Project URL and anon public key into `assets/auth.js`.

Now one Google account works for both Ainexbot and nx7. New sign-ups get a 14-day trial automatically.

**Managing clients (Supabase > Table editor):**
- `nx7_accounts`: set `plan` to `starter`, `growth` or `pro` when they pay; `paused` to stop the bot. Set `channels` to e.g. `{"messenger":"on"}` when a channel is live.
- `nx7_requests`: channel, plan, go-live and deletion requests from the dashboard. Set `status` to `done` when handled.
- `nx7_bots`: what each client taught their bot.
- `nx7_usage`: AI replies per client per month.

## 3. Turn on real AI

```bash
supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
supabase functions deploy nx7-chat --no-verify-jwt
```

Paste the function URL into `endpoint` in each page's `window.nx7Config` (bottom of every page) and into the code shown in the dashboard. Without a `clientId` the function is nx7's own sales assistant; with a client's ID it answers as their bot from their saved info, stops after 300 replies on a trial, and pauses when a trial ends or the plan is `paused`.

## 4. Save leads to Google Sheets

Follow `apps-script/leads.gs`, then paste the web app URL into `leadWebhook`.

## 5. The chat widget

Home tab (greeting, ask a question, other channels, book a demo, start trial) and Chat tab. Options:

`botName`, `subtitle`, `headline`, `replyTime`, `greeting`, `quickReplies`, `channels` (`{ messenger, instagram, whatsapp, email }`), `bookUrl`, `bookLabel`, `signupUrl`, `clientId`, `endpoint`, `leadWebhook`, `contactEmail`, `color`, `gradient`, `position`, `poweredBy`, `openOnLoad`.

API: `nx7.open()`, `nx7.close()`, `nx7.toggle()`, `nx7.send("text")`, `nx7.lead({...})`.

## Install as an app (PWA)
The site and dashboard install to a phone home screen. `manifest.webmanifest` and `sw.js` handle it, and it only works over https (any normal host). On Android a small "Get the nx7 app" banner appears; on iPhone people tap Share, then Add to Home Screen. After changing files, bump the cache name in `sw.js` (`nx7-v3` → `nx7-v4`) so phones pick up the new version.

## Sign in with Google and Facebook
Both run through the same Supabase project as Ainexbot. Your Supabase callback URL is `https://YOUR-PROJECT.supabase.co/auth/v1/callback` (Supabase > Authentication > Providers shows it).

**Google** (skip if Ainexbot already uses it: it's the same project)
1. Google Cloud Console > APIs & Services > Credentials > your OAuth client: add the callback URL under Authorized redirect URIs, and your nx7 domain under Authorized JavaScript origins.
2. Supabase > Authentication > Providers > Google: on, with that client ID and secret.

**Facebook**
1. developers.facebook.com > Create app > use case "Authenticate and request data from users with Facebook Login".
2. Facebook Login > Settings: paste the callback URL into Valid OAuth Redirect URIs. Save.
3. Use cases > Customize: add the `email` permission (public_profile is on by default).
4. App settings > Basic: add your nx7 domain, Privacy Policy URL `https://YOUR-NX7-DOMAIN/privacy.html` and User data deletion URL `https://YOUR-NX7-DOMAIN/data-deletion.html`. Copy the App ID and App Secret.
5. Supabase > Authentication > Providers > Facebook: on, paste the App ID and App Secret. Save.
6. Switch the Meta app from Development to Live. Until then only you and people with a role on the app can sign in.

**Both**
- Supabase > Authentication > URL configuration: add `https://YOUR-NX7-DOMAIN/app.html` to Redirect URLs.
- Fill in `url` and `anonKey` at the top of `assets/auth.js`.
- Turning on Facebook in the shared project doesn't add a Facebook button to Ainexbot; each site only shows its own buttons.

## How it works page (3D walkthrough)
`how-it-works.html` is a full-screen 3D walkthrough driven by scrolling. The videos are `assets/video/walk-16x9.mp4` (desktop) and `walk-9x16.mp4` (phones), encoded with a keyframe every 6 frames so scrubbing is smooth. The click points and chapter text are set in `/build/walk_page.py` (`SPOTS` and `CHAPS`). Your host must support byte-range requests for video (all normal hosts do).

## Ainex logos in the menu
Put the logo files in `assets/img/brands/` and write their file names in `BRAND` at the top of `assets/chrome.js`. Empty = letter badge.

## Videos
- `assets/video/logo-loop.mp4`: your Gemini logo clip, made into a seamless 9-second loop behind the dark band on the home page.
- `assets/video/devices.mp4`: your Gemini laptop and phone clip, with the green screens replaced by the real nx7 home page and dashboard. Used on the Work page.

## Light and dark mode

The moon/sun button switches themes and remembers the choice. Colours for both themes are the `:root` variables at the top of `assets/site.css`.

## Next: Messenger, Instagram and WhatsApp replies

The widget covers website chat. Answering on Meta channels needs a Meta app under the Ainexbot business, Business Verification and App Review, then a webhook function that calls the same AI. The client playbook doc lists the steps.
