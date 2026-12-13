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

## Development and preview

- Migration `20261213200634_ez4dev_community.sql` matches the version recorded by Supabase. The initial review used the local timestamp 20261213161802. The SQL is identical. Do not apply a second copy.
- Run `npm run test:db` to check RLS, grants, RPC contracts, ownership, topic acceptance, visibility, moderation, and the empty initial database on isolated PostgreSQL 17. Test accounts only exist in memory.
- The Cloudflare Pages project is `ez4dev-community`. Its production branch is `release`. Use only the preview branch `preview` for this rollout. With the two public settings available at build time, build for the root base path. Upload only `dist` including the generated security headers.
- Exact Supabase Auth redirect allowlist entries for the stable preview alias are `https://preview.ez4dev-community.pages.dev/account` and `https://preview.ez4dev-community.pages.dev/reset-password`. Keep the existing site URL. Registration and recovery links use PKCE and require the same browser profile as the original request.
- Check `/community`, `/forum`, `/blog`, `/account`, `/admin`, a missing detail page and the tool workspaces after deployment. Never use publicly visible seed records as a smoke test.

## Administration

The operator must verify the account holder before adding their Auth UUID to `ez.admins` through trusted database administration. No public API grants roles. A moderator also needs to save their public profile. In `/admin` compare the destination, requested permissions and linked screenshots to the submission before approving. Report resolution is separate from removing content. `/admin/blog` offers drafts, timed publication and immediate publishing for English and Turkish articles.

To revert a frontend preview, publish a known-good build to the same preview branch. Avoid dropping tables or removing policies as a deployment rollback. Schema changes require their own review.
