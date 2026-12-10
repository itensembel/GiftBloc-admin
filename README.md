# GiftBloc — Admin

Admin panel for the [GiftBloc website](https://github.com/itensembel/GiftBloc-website), intended for
`admin.giftbloc.com`. Admins can:

- **Products** — add, edit, hide/show, feature and delete products (images, title, description, category, minimum quantity, optional starting price)
- **Carousel** — manage, reorder and switch on/off the centred homepage slides
- **Categories** — create categories used for filtering and homepage tiles
- **Enquiries** — review website enquiries, reply on WhatsApp and track status
- **Clients** — logos for the homepage "Trusted by" strip (hidden until one is added)
- **Testimonials** — customer quotes for the homepage (hidden until one is active)
- **Settings** — announcement bar text and the homepage hero headline

## Tech stack

Next.js 16 (App Router) · Tailwind CSS v4 · Firebase Auth + Firestore · Cloudinary (signed uploads) · Vercel

## How it is secured

- **Sign-in:** Firebase Authentication (email + password). An account is treated as an admin only if a
  document `admins/{uid}` exists in Firestore. Any other account is signed out immediately.
- **Data:** [`firebase/firestore.rules`](firebase/firestore.rules) only lets admins write. The public can
  read visible products, active slides, active testimonials, categories, clients and site settings, and can
  create validated enquiries.
- **Images:** the Cloudinary API secret stays on the server. `/api/cloudinary/sign` and
  `/api/cloudinary/delete` verify the caller's Firebase ID token and admin status before signing an
  upload or deleting a file, and only touch assets inside the configured folder.
- The admin site is excluded from search engines and cannot be embedded in frames.

## Project structure

```
firebase/                   Firestore security rules and indexes
src/
├── app/
│   ├── (dashboard)/        Authenticated pages: dashboard, products, carousel, categories,
│   │                       enquiries, clients, testimonials, settings
│   ├── api/cloudinary/     Server routes that sign uploads and delete images
│   └── login/              Sign-in page
├── components/
│   ├── auth/               Auth context, route guard, setup notice
│   ├── enquiries/          Enquiry list
│   ├── layout/             Sidebar shell, brand
│   ├── media/              Cloudinary image uploader
│   ├── products/           Product form
│   └── ui/                 Buttons, form controls, modal, badges, cards
├── lib/
│   ├── server/             Server-only helpers (token verification, Cloudinary signing)
│   ├── services/           Firestore CRUD for each collection
│   ├── firebase.ts         Firebase initialisation
│   ├── hooks.ts            Live Firestore subscription hook
│   └── media.ts            Browser upload and delete helpers
└── types/                  Shared TypeScript types
```

## Setup checklist

### 1. Firebase

1. Create a project in the [Firebase console](https://console.firebase.google.com).
2. **Build → Firestore Database → Create database** (production mode).
3. **Build → Authentication → Sign-in method →** enable **Email/Password**.
4. **Project settings → Your apps →** add a **Web app** and copy its config into the `NEXT_PUBLIC_FIREBASE_*`
   variables (use the same values in the website project).
5. **Deploy the security rules.** Either paste `firebase/firestore.rules` into **Firestore → Rules** and
   publish, or run:
   ```bash
   npx firebase-tools login
   npx firebase-tools deploy --only firestore:rules --project <your-project-id>
   ```
6. **Create the first admin** — with the script (recommended):
   1. **Project settings → Service accounts → Generate new private key.** Save the file as
      `secrets/firebase-service-account.json` (the `secrets/` folder is gitignored; never commit this key).
   2. Fill in `ADMIN_EMAIL` and `ADMIN_PASSWORD` (8+ characters) in `.env.local`.
   3. Run `npm run create-admin`. It creates the login (or resets its password if it exists) and the
      `admins/{uid}` record. Run it again any time to reset the password.

   Or by hand: **Authentication → Users → Add user**, copy the user's **UID**, then
   **Firestore → Start collection** `admins` → Document ID = *that UID* → add any field, e.g. `email`.
7. **Authentication → Settings → Authorized domains:** add `admin.giftbloc.com`.

### 2. Cloudinary

From **Cloudinary Console → Settings → API Keys**, copy the cloud name, API key and API secret into the
`CLOUDINARY_*` variables. Uploads are stored under `giftbloc/products`, `giftbloc/slides`,
`giftbloc/categories` and `giftbloc/clients`.

### 3. Run locally

```bash
npm install
cp .env.example .env.local   # fill in Firebase + Cloudinary values
npm run dev                  # http://localhost:3001
```

### 4. Deploy to Vercel

1. Import this repository as a **separate** Vercel project (framework preset: **Next.js**).
2. Add every variable from `.env.example`. Keep `CLOUDINARY_API_SECRET` without the `NEXT_PUBLIC_` prefix.
3. Under **Settings → Domains**, add `admin.giftbloc.com` and create the DNS record Vercel shows.

## Firestore data model

| Collection | Fields |
| ---------- | ------ |
| `products` | `title`, `slug`, `description`, `images[] {url, publicId}`, `categoryId`, `categoryName`, `minQuantity`, `price`, `featured`, `visible`, `createdAt`, `updatedAt` |
| `categories` | `name`, `slug`, `imageUrl`, `imagePublicId`, `order` |
| `slides` | `eyebrow`, `title`, `subtitle`, `imageUrl`, `imagePublicId`, `ctaLabel`, `ctaHref`, `order`, `active` |
| `enquiries` | `name`, `phone`, `quantity`, `message`, `company`, `city`, `productId`, `productTitle`, `productSlug`, `source`, `status`, `createdAt` |
| `clients` | `name`, `logoUrl`, `logoPublicId`, `order` |
| `testimonials` | `name`, `role`, `company`, `quote`, `order`, `active` |
| `settings` | Single document `site`: `announcement`, `heroTitle`, `heroSubtitle` |
| `admins` | Document ID = admin's Firebase Auth UID |

## Scripts

| Command | Purpose |
| ------- | ------- |
| `npm run dev` | Local development server on port 3001 |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | TypeScript check |
