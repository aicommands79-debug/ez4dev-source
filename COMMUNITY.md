# ez4dev community rollout

## Boundaries

- Keep the built-in tools local and independent of Supabase. Tool inputs, file names and results never enter community requests.
- Build the existing GitHub site at /ez4dev-source/ and the isolated Pages preview at /. Keep the production workflow and domains unchanged.
- Browser configuration contains only the project URL and a public publishable key. Never put privileged database credentials in a frontend environment.
- No sample community content, public buckets, embeds or third-party scripts. Store screenshot references as HTTPS links. Launch reviewed tools in a separate tab with the origin and declared permissions visible.
- The viewer can only read visible records. Account and moderation UI provides convenience checks. PostgreSQL is responsible for authorization.

## Steps

1. Review the migration before use. The private ez schema holds profiles, admins, tools, topics, replies, posts, reports and moderation_log. Row policies restrict visibility. Explicit read and write functions expose a bounded API. No initial admin or user is created.
2. Add the session and RPC client, public views, password flows, bilingual copy and accessible forms. Keep authentication independent from public navigation. Parse Markdown with raw HTML disabled. Render hyperlinks only after protocol checks.
3. Wire submissions, moderation, forum replies and editorial publishing. Verify empty states, errors, routing, keyboard operation, narrow screens, and existing tool behavior with the production build.
4. Stop for explicit SQL approval. Test in a development database first. Check anonymous reads, user isolation, admin-only transitions, duplicate reports, acceptance, draft protection and foreign keys. Test writes in isolated transactions and do not seed the hosted site.
5. Connect the approved development project to a non-production Pages deployment. Register the exact auth redirect paths for the preview, test deep links, then verify the deployed bundle. Do not merge or switch live domains without separate approval.

## Operation

Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in an ignored .env.local file or the preview build environment. Set VITE_SITE_BASE=/ for the Cloudflare build. Register the exact /account and /reset-password callback URLs in Supabase Auth for that origin. Choose the initial administrator explicitly by verified account ID through trusted database administration. A site member cannot promote themselves.
