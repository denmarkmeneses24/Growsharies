# Launch checklist

1. Run `final_schema.sql` in Supabase.
2. Run `diagnostics.sql`; confirm there are no failed checks.
3. Upload ALL files directly to the GitHub repository root.
4. Import the repo in Vercel with Framework Preset: Other.
5. Do not set an npm/Vite build command.
6. Set Supabase Auth Site URL + Redirect URL to the final Vercel URL.
7. Test with two accounts: create list, join by REF, both add items, buy item, group chat, private chat, close/reopen.
