# Growsharies Static Final Validation

## Architecture
- Plain static HTML + CSS + JavaScript frontend
- Supabase browser client for Auth, Database, Realtime and Storage
- GitHub repository can contain every file at the repository root
- Vercel deploy requires no React/Vite/npm build

## Final fixes carried into the static rebuild
- Profile self-repair through `ensure_my_profile`
- Six-character user ID and grocery reference backend contract
- All active-list members can add grocery items
- Item creator or list creator can edit prepared item details
- Only list creator can close/reopen
- Actual purchase price/store + buyer recording
- Buyer totals keyed by user ID, not display name
- Grocery and private message profile photos
- Realtime refresh includes profiles, list membership and private chat membership
- Join query is preserved through email-confirmation redirect
- Avatar upload cleans up the new file if profile update fails
- Activity feed text/details remain Tagalog
- Approved Growsharies white-background logo wired as brand/PWA/app icon

## Automated checks run
- `node --check app.js`: PASS
- `vercel.json` JSON parse: PASS
- `manifest.webmanifest` JSON parse: PASS
- HTML duplicate IDs: none
- Missing local HTML asset references: none
- Frontend table references all exist in `final_schema.sql`
- Frontend RPC references all exist in `final_schema.sql`
- Avatars bucket setup present in SQL
- Member item-insert RLS policy present
- No `package.json`, Vite, React, Wrangler or `dist` dependency
- No subfolders in the package

## Live checks still required
The package cannot execute SQL against your private Supabase project or deploy to your Vercel account from this environment. Before production use, run `final_schema.sql`, then `diagnostics.sql`, then test two real accounts on the deployed Vercel URL.
