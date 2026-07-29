# ToolMaster — Industrial Safety Equipment Catalog

A production-ready storefront + admin dashboard for an industrial safety
equipment catalog business, built with vanilla HTML/CSS/JS (ES modules) and
Firebase. Customers browse products and submit quotation requests; your team
manages the catalog and orders from a dedicated admin dashboard.

No frameworks, no build step, no custom backend server — open the files in a
browser (via a local static server) or deploy to Firebase Hosting as-is.

**Images are links, not uploads.** This project does not use Firebase
Storage. Every image field in the admin dashboard is a "paste an image URL"
text box — the link is stored in the Firebase Realtime Database and the
`<img>` tag loads directly from wherever you're hosting the picture. See
**`FIREBASE_SETUP.md`** for the full walkthrough of why and how.

---

## 1. Project structure

```
ToolMaster/
├── index.html, categories.html, category-details.html, product-details.html,
│   search.html, cart.html, checkout.html, about.html, contact.html,
│   privacy.html, terms.html, 404.html        <- public storefront pages
├── admin/                                     <- admin dashboard pages
│   ├── login.html, dashboard.html, products.html, categories.html,
│   │   orders.html, brands.html, testimonials.html, homepage.html,
│   │   settings.html, profile.html, activity.html
├── css/                                       <- variables, base, components,
│                                                  pages, admin, animations
├── js/
│   ├── firebase/        firebase-config.js (YOUR CREDENTIALS GO HERE), firebase-init.js
│   ├── services/        one file per Firestore collection, plus
│   │                     image-link-service.js (Realtime Database)
│   ├── components/       navbar, footer, cards, theme, page-shell
│   ├── utils/            cart (localStorage), toast, helpers
│   ├── pages/            one controller per public page
│   └── admin/             admin shell, auth guard, image-link-field helper,
│                          one controller per admin page
├── firestore.rules        <- Cloud Firestore security rules
└── database.rules.json    <- Realtime Database security rules (image links)
```

## 2. Set up Firebase

**See `FIREBASE_SETUP.md` for the full, detailed walkthrough** (screenshots-
in-words level of detail, plus troubleshooting). Short version:

1. Create a Firebase project and register a Web app.
2. Enable **Authentication** (Email/Password) and create your admin user.
3. Enable **Cloud Firestore** → publish `firestore.rules`.
4. Enable **Realtime Database** → publish `database.rules.json` → copy its
   `databaseURL`.
5. Paste all config values (including `databaseURL`) into
   `js/firebase/firebase-config.js`.

Firebase Storage is **not used** and does not need to be enabled.

### Firestore collections

These are created automatically the first time you use each admin section —
no manual setup required:

| Collection     | Written from                          |
| -------------- | ------------------------------------- |
| `categories`   | Admin → Categories                    |
| `products`     | Admin → Products                      |
| `orders`       | Storefront checkout                   |
| `brands`       | Admin → Brands                        |
| `testimonials` | Admin → Testimonials                  |
| `settings`     | Admin → Settings / Homepage           |
| `activity`     | Automatically logged by admin actions |

### Realtime Database nodes (image links only)

Also created automatically — see `js/services/image-link-service.js` for
the exact structure:

| Node                | Holds                            |
| ------------------- | -------------------------------- |
| `productImages`     | `{ productId: [url, url, ...] }` |
| `categoryImages`    | `{ categoryId: url }`            |
| `brandLogos`        | `{ brandId: url }`               |
| `testimonialPhotos` | `{ testimonialId: url }`         |
| `siteImages`        | `{ logo, favicon, banner }`      |

## 3. Set up EmailJS (optional but recommended)

1. Create a free account at [emailjs.com](https://www.emailjs.com).
2. Add an Email Service (Gmail, Outlook, etc.) → copy the **Service ID**.
3. Create three Email Templates:
   - **Customer confirmation** — sent to the customer after checkout.
   - **Business notification** — sent to your team's inbox for every new order
     Available template variables: `order_number`, `customer_name`,
     `customer_company`, `customer_phone`, `customer_email`, `order_total`,
      `order_items`, `company_name`, `to_email`.
   - **Contact form notification**: use the HTML in
     `EMAILJS_CONTACT_TEMPLATE.html`. Its variables are `name`, `email`,
     `phone`, `time`, `message`, `subject`, `to_email`, and `reply_to`.
4. Account → General → copy your **Public Key**.
5. Paste all five values into `js/firebase/firebase-config.js` under
   `emailjsConfig`.

If EmailJS isn't configured (or a send fails), checkout still succeeds and
the order is still saved to Firestore — email is a courtesy notification,
never a blocker.

## 4. Run locally

Any static file server works, since this project uses ES modules (which
browsers block from `file://` URLs). For example:

```bash
npx serve .
# or
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## 5. Deploy to Firebase Hosting

```bash
npm install -g firebase-tools
firebase login
firebase init hosting   # point the public directory at this project's root
firebase deploy
```

## 6. First-time content setup

1. Log into `/admin/login.html` with the admin account you created in step 2.
2. Add your categories first (Admin → Categories) — paste an image link for each.
3. Add products under those categories (Admin → Products) — paste one or
   more image links, fill in specs/features/applications, mark items
   Featured as needed.
4. Optionally add brand logos and testimonials for the homepage.
5. Fill in Settings (company info, logo, favicon, contact details, social
   links) and the Homepage banner.
6. Visit the storefront — your catalog is live.

## Notes

- The cart is stored in `localStorage` and persists across page refreshes.
- Checkout is a **quote request**, not a payment flow — orders land in
  Admin → Orders with a "Pending" status for your team to follow up on.
- Order numbers follow the pattern `TW-YYYYMMDD-######`.
- Dark/light theme is user-toggleable and persisted in `localStorage`.
- Images are external links — nothing is uploaded to or stored as a file in
  Firebase. See `FIREBASE_SETUP.md` for the full explanation.
