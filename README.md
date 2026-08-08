# Growsharies — Static GitHub + Vercel Build

This is the launch-oriented static frontend. There is **no React, Vite, npm, package.json, dist folder, or build command**. Supabase remains the dynamic backend for Auth, PostgreSQL, Realtime, Storage and chat.

## One-folder GitHub upload
Upload every file in this folder directly to the repository root. Do not create `src`, `public`, `supabase`, or other subfolders.

## Supabase
1. Open Supabase > SQL Editor.
2. Run `final_schema.sql` once. It is designed to repair/re-run without dropping user data.
3. Run `diagnostics.sql`. Resolve any reported issue before launch.
4. In Authentication > URL Configuration, set the Vercel production URL as Site URL and add it to Redirect URLs.

## Vercel
Import the GitHub repository. Use Framework Preset **Other**. This project is static and has no build command. The root `index.html` is deployed directly.

## Supabase browser key
`app.js` contains the Supabase project URL and publishable browser key from the existing Growsharies project. A publishable/anon browser key is not a service-role secret; Row Level Security in `final_schema.sql` is the security boundary. Never put a service-role key in this frontend.

## Main repaired behavior
- Email/password auth and profile repair
- Permanent 6-character User ID
- Create/join lists by 6-character reference
- All list members can add items
- Creator can edit all items; members can edit items they created
- Only creator can close/reopen a list
- Buyer records actual price and actual store
- Buyer totals are keyed by user ID
- Grocery and private chat with profile photos
- Realtime refresh for profiles, lists, members, items, chats and messages
- PWA/app icons use the white-background Growsharies logo
