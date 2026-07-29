# Firebase Setup Instructions — ToolMaster

This project uses **three** Firebase products, and deliberately does **not**
use Firebase Storage:

| Product               | What it's used for                                                                                                         |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **Authentication**    | Admin login only (email/password)                                                                                          |
| **Cloud Firestore**   | All catalog data — products, categories, orders, brands, testimonials, settings, activity log                              |
| **Realtime Database** | Image **links only** — the admin pastes a URL, it's saved here, and every `<img>` on the site loads directly from that URL |
| ~~Storage~~           | **Not used.** No files are ever uploaded to Firebase.                                                                      |

If you've used Firebase before mainly with Storage-based image uploads, the
one thing to unlearn here: there is no upload button anywhere in this admin
dashboard. Every image field is a plain text box where you paste a link to
an image that's already hosted somewhere (your own server, a CDN, an image
host like Cloudinary/Imgur, etc.). Firebase itself never touches the image
bytes — it only remembers the link.

---

## Step 1 — Create your Firebase project

1. Go to [console.firebase.google.com](https://console.firebase.google.com).
2. Click **Add project**, name it (e.g. `ToolMaster`), and finish the wizard.
   Google Analytics is optional — you can skip it.
3. Once created, you'll land on the project's Overview page.

## Step 2 — Register a Web App

1. On the Overview page, click the **`</>`** (Web) icon to add a web app.
2. Give it a nickname (e.g. `ToolMaster-web`). You do **not** need Firebase
   Hosting set up at this point (you can add it later — see Step 7).
3. Click **Register app**. Firebase will show you a config object like:

   ```js
   const firebaseConfig = {
     apiKey: "AIzaSy...",
     authDomain: "ToolMaster-xxxxx.firebaseapp.com",
     projectId: "ToolMaster-xxxxx",
     storageBucket: "ToolMaster-xxxxx.appspot.com",
     messagingSenderId: "123456789012",
     appId: "1:123456789012:web:abcdef123456",
   };
   ```

4. Keep this tab open — you'll copy these values in Step 6. (Ignore
   `storageBucket` — this project doesn't use it.)

## Step 3 — Enable Authentication

1. Left sidebar → **Build → Authentication** → **Get started**.
2. Under **Sign-in method**, click **Email/Password**, toggle it **Enabled**,
   and click **Save**.
3. Go to the **Users** tab → **Add user**.
4. Enter the email and password you want to use to log into `/admin`. This
   is your admin account — there's no separate signup flow, so create every
   admin user this way.

## Step 4 — Enable Cloud Firestore

1. Left sidebar → **Build → Firestore Database** → **Create database**.
2. Choose a location close to your users, and start in **Production mode**
   (the security rules below will handle access control).
3. Once created, go to the **Rules** tab and replace the contents with the
   entire text of `firestore.rules` from this project. Click **Publish**.

You don't need to manually create any collections — `products`,
`categories`, `orders`, `brands`, `testimonials`, `settings`, and `activity`
are all created automatically the first time the admin dashboard writes to
them.

## Step 5 — Enable Realtime Database (for image links)

This is the step that's easy to miss if you've only used Firestore before —
Realtime Database is a **separate product** with its own tab.

1. Left sidebar → **Build → Realtime Database** → **Create database**.
2. Choose a location, and start in **Locked mode** (the rules below replace
   the default locked-down rules).
3. Once created, note the URL shown at the top of the Realtime Database page —
   it looks like:

   ```
   https://ToolMaster-xxxxx-default-rtdb.firebaseio.com
   ```

   (or with a region suffix, e.g. `...-default-rtdb.asia-southeast1.firebasedatabase.app`)

   **Copy this — it's the `databaseURL` value you'll paste in Step 6.**

4. Go to the **Rules** tab (within Realtime Database, not Firestore) and
   replace the contents with the entire text of `database.rules.json` from
   this project. Click **Publish**.

That's it — no collections/nodes to create manually. The first time you
paste an image link in the admin dashboard, the corresponding node
(`productImages`, `categoryImages`, `brandLogos`, `testimonialPhotos`, or
`siteImages`) is created automatically.

## Step 6 — Paste your credentials into the project

Open `js/firebase/firebase-config.js` and fill in every value:

```js
export const firebaseConfig = {
  apiKey: "AIzaSy...", // from Step 2
  authDomain: "ToolMaster-xxxxx.firebaseapp.com", // from Step 2
  projectId: "ToolMaster-xxxxx", // from Step 2
  databaseURL: "https://ToolMaster-xxxxx-default-rtdb.firebaseio.com", // from Step 5
  messagingSenderId: "123456789012", // from Step 2
  appId: "1:123456789012:web:abcdef123456", // from Step 2
};
```

`databaseURL` is the one value that doesn't come from the standard "copy
config" snippet in Step 2 — you have to grab it separately from the Realtime
Database page in Step 5. If you forget it, every image-link save/read will
silently fail (the rest of the site still works, just without images).

## Step 7 — (Optional) Deploy with the Firebase CLI instead of the console

If you'd rather deploy rules from the command line instead of pasting them
into the console UI:

```bash
npm install -g firebase-tools
firebase login
firebase init
#  - Select "Firestore" and "Realtime Database" (spacebar to select, enter to confirm)
#  - Use existing project -> pick your project
#  - Firestore rules file: firestore.rules (already in this project — keep the name)
#  - Realtime Database rules file: database.rules.json (already in this project — keep the name)

firebase deploy --only firestore:rules,database
```

If you also want to host the site on Firebase Hosting:

```bash
firebase init hosting
#  - Public directory: . (the root of this project)
#  - Configure as single-page app: No
firebase deploy --only hosting
```

## Step 8 — How images actually work in the admin dashboard

Every image field in the admin dashboard is the same pattern:

1. Paste a direct image URL into the text box (it must be a link that
   resolves straight to an image file — right-click an image anywhere online
   and choose "Copy image address" to get one, or use the URL your CDN/image
   host gives you).
2. Click **Preview** (or click away from the field) to confirm it loads.
3. Click **Save** / **Create** / **Save changes** on that form.

Behind the scenes:

- The link is written to the Realtime Database under a path keyed by the
  product/category/brand/testimonial's Firestore document ID (see the
  comments in `js/services/image-link-service.js` for the exact structure).
- When the storefront or admin dashboard loads that product/category/etc.,
  the corresponding service file (`product-service.js`, `category-service.js`,
  etc.) automatically fetches the matching link(s) from the Realtime Database
  and attaches them to the object — so `product.images`, `category.image`,
  `brand.logo`, and `testimonial.photo` all work exactly as if the data had
  been stored in one place.

Products support **multiple** image links (a gallery, reorderable, with a
"Set cover" button for which one shows first in listings). Categories,
brands, testimonials, and the site logo/favicon/banner each take a single
image link.

## Step 9 — First-time content setup

1. Log into `/admin/login.html` with the admin account you created in Step 3.
2. Add your categories first (Admin → Categories) — paste a category image
   link for each.
3. Add products under those categories (Admin → Products) — paste one or
   more image links, fill in specs/features/applications, mark items
   Featured as needed.
4. Optionally add brand logos and testimonials for the homepage (same
   paste-a-link pattern).
5. Fill in Settings (company info, logo, favicon, social links) and the
   Homepage banner.
6. Visit the storefront — your catalog is live.

---

## Troubleshooting

**"Permission denied" errors when saving in the admin dashboard**
→ Make sure you published `firestore.rules` (Step 4) _and_
`database.rules.json` (Step 5) — they're two separate Rules tabs in two
separate products, and it's easy to only do one.

**Images don't show up anywhere on the site**
→ Check `databaseURL` in `firebase-config.js` is filled in and correct
(Step 5/6). Open your browser's dev console — a Realtime Database
permission or "no databaseURL" error will show up there immediately.

**Pasted an image link but the preview shows broken/blank**
→ Some sites (including many social media platforms) block "hotlinking"
— loading their images directly on another website. Use a link from a
CDN or image host that explicitly allows hotlinking (or your own server).

**Login redirects back to the login page immediately**
→ Confirm Email/Password sign-in is enabled (Step 3) and that you're using
an account you created under Authentication → Users, not just any email.
