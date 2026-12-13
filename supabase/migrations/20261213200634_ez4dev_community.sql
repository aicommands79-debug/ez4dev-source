-- ez4dev community. Keep ez out of exposed schemas. No seed users, content or roles.
-- Only the two invoker functions in public are Data API entry points.
create schema ez;
revoke all on schema ez from public, anon, authenticated, service_role;
alter default privileges in schema ez revoke execute on functions from public;

-- No HTTP requests here. Moderators still verify the destination before publication.
create function ez.https(value text) returns boolean
language sql immutable strict set search_path = '' as $$
  select length(value) <= 2048
    and value !~ '[[:space:][:cntrl:]\\]'
    and value ~* '^https://([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]([a-z0-9-]{0,61}[a-z0-9])?(:443)?([/?#].*)?$'
    and value !~* '^https://[^/?#]+\.(local|localhost|internal|localdomain)([:/?#]|$)'
$$;

create function ez.items_ok(items text[], max_items integer, max_len integer, urls boolean default false)
returns boolean language sql immutable strict set search_path = '' as $$
  select cardinality(items) <= max_items and not exists (
    select 1 from unnest(items) as i(v)
    where v is null or v !~ '[^[:space:]]' or length(v) > max_len or (urls and not ez.https(v))
  )
$$;

-- Profiles contain exclusively public user-entered fields. Never copy Auth metadata.
create table ez.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,32}$'),
  display_name text not null check (length(display_name) between 1 and 64),
  bio text not null default '' check (length(bio) <= 500),
  website text not null default '' check (website = '' or ez.https(website))
);

-- Provisioned out of band by the database operator. No self-service role changes.
create table ez.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table ez.tools (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique default gen_random_uuid()::text,
  author_id uuid not null references ez.profiles(id) on delete cascade,
  title text not null check (length(title) between 1 and 140 and title ~ '[^[:space:]]'),
  summary text not null check (length(summary) <= 300),
  description text not null check (length(description) <= 12000),
  category text not null check (length(category) <= 48),
  version text not null check (length(version) <= 48),
  url text not null check (url = '' or ez.https(url)),
  permissions text[] not null default '{}' check (ez.items_ok(permissions, 12, 80)),
  screenshots text[] not null default '{}' check (ez.items_ok(screenshots, 6, 2048, true)),
  license text not null check (length(license) <= 80),
  changelog text not null default '' check (length(changelog) <= 4000),
  status text not null check (status in ('draft','pending','published','rejected','removed')),
  created_at timestamptz not null default now(),
  published_at timestamptz,
  check (status = 'draft' or ez.items_ok(array[summary,description,category,version,url,license], 6, 12000)),
  check ((status in ('published','removed')) = (published_at is not null))
);

create table ez.topics (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references ez.profiles(id) on delete cascade,
  title text not null check (length(title) between 1 and 140 and title ~ '[^[:space:]]'),
  body text not null check (length(body) between 1 and 20000 and body ~ '[^[:space:]]'),
  category text not null check (length(category) between 1 and 48 and category ~ '[^[:space:]]'),
  accepted_reply_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status text not null default 'published' check (status in ('published','removed'))
);

create table ez.replies (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references ez.profiles(id) on delete cascade,
  topic_id uuid references ez.topics(id) on delete cascade,
  tool_id uuid references ez.tools(id) on delete cascade,
  body text not null check (length(body) between 1 and 10000 and body ~ '[^[:space:]]'),
  created_at timestamptz not null default now(),
  status text not null default 'published' check (status in ('published','removed')),
  check (num_nonnulls(topic_id, tool_id) = 1),
  unique (topic_id, id)
);

-- The accepted reply must belong to this topic, never to another topic or tool.
alter table ez.topics add constraint accepted_in_topic
  foreign key (id, accepted_reply_id) references ez.replies(topic_id, id)
  on delete set null (accepted_reply_id);

create table ez.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique default gen_random_uuid()::text,
  author_id uuid not null references ez.profiles(id) on delete cascade,
  lang text not null check (lang in ('en','tr')),
  title text not null check (length(title) between 1 and 140 and title ~ '[^[:space:]]'),
  summary text not null check (length(summary) <= 300),
  body text not null check (length(body) <= 100000),
  tags text[] not null default '{}' check (ez.items_ok(tags, 12, 48)),
  status text not null check (status in ('draft','scheduled','published','removed')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  check (status = 'draft' or (body ~ '[^[:space:]]' and summary ~ '[^[:space:]]')),
  check ((status = 'draft') = (published_at is null)),
  check (published_at is null or isfinite(published_at))
);

create table ez.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references ez.profiles(id) on delete cascade,
  kind text not null check (kind in ('tool','topic','reply','post')),
  target_id uuid not null,
  reason text not null check (length(reason) between 1 and 1000 and reason ~ '[^[:space:]]'),
  status text not null default 'open' check (status in ('open','resolved')),
  created_at timestamptz not null default now(),
  unique (reporter_id, kind, target_id)
);

create table ez.moderation_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  kind text not null check (kind in ('tool','topic','reply','post','report')),
  target_id uuid not null,
  decision text not null check (decision in ('published','rejected','removed','resolved')),
  note text not null default '' check (length(note) <= 1000),
  created_at timestamptz not null default now()
);

create index on ez.tools(author_id, created_at desc);
create index on ez.tools(status, published_at desc, id);
create index on ez.topics(author_id);
create index on ez.topics(accepted_reply_id);
create index on ez.topics(status, updated_at desc, id);
create index on ez.replies(author_id);
create index on ez.replies(topic_id, created_at, id);
create index on ez.replies(tool_id, created_at, id);
create index on ez.posts(author_id);
create index on ez.posts(lang, published_at desc, id);
create index on ez.reports(status, created_at, id);
create index on ez.moderation_log(actor_id);

alter table ez.profiles enable row level security;
alter table ez.admins enable row level security;
alter table ez.tools enable row level security;
alter table ez.topics enable row level security;
alter table ez.replies enable row level security;
alter table ez.posts enable row level security;
alter table ez.reports enable row level security;
alter table ez.moderation_log enable row level security;

-- This helper can check only the caller's own Auth row. Never return private Auth fields.
create function ez.viewer() returns uuid language sql stable security definer set search_path = '' as $$
  select u.id from auth.users u where u.id = (select auth.uid())
    and u.is_anonymous is not true and u.deleted_at is null
    and (u.banned_until is null or u.banned_until <= now())
$$;
create function ez.is_admin() returns boolean language sql stable security invoker set search_path = '' as $$
  select exists (select from ez.admins where user_id = (select ez.viewer()))
$$;

create policy public_profiles on ez.profiles for select to anon, authenticated using (true);
create policy own_admin_flag on ez.admins for select to authenticated using (user_id = (select ez.viewer()));
create policy public_tools on ez.tools for select to anon using (status = 'published');
create policy member_tools on ez.tools for select to authenticated
  using (status = 'published' or author_id = (select ez.viewer())
    or (status in ('pending','removed') and (select ez.is_admin())));
create policy public_topics on ez.topics for select to anon using (status = 'published');
create policy member_topics on ez.topics for select to authenticated
  using (status = 'published' or (select ez.is_admin()));
create policy public_posts on ez.posts for select to anon
  using (status in ('scheduled','published') and published_at <= now());
create policy member_posts on ez.posts for select to authenticated
  using ((status in ('scheduled','published') and published_at <= now()) or (select ez.is_admin()));
create policy public_replies on ez.replies for select to anon using (
  status = 'published' and
  (exists (select from ez.topics t where t.id = topic_id and t.status = 'published')
   or exists (select from ez.tools t where t.id = tool_id and t.status = 'published'))
);
create policy member_replies on ez.replies for select to authenticated using (
  (select ez.is_admin()) or (status = 'published' and
  (exists (select from ez.topics t where t.id = topic_id and t.status = 'published')
   or exists (select from ez.tools t where t.id = tool_id and t.status = 'published')))
);
create policy admin_reports on ez.reports for select to authenticated using ((select ez.is_admin()));
-- No client role can query or modify the private audit trail.
create policy deny_log_read on ez.moderation_log for select to anon, authenticated using (false);

create function ez.author(uid uuid) returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('id', id, 'username', username, 'display_name', display_name)
  from ez.profiles where id = uid
$$;

-- Public routes always filter for published content, even when viewed as an admin.
-- Member and staff routes require their own access checks, in addition to RLS.
create function public.ez_read(p_action text, p_args jsonb default '{}') returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare
  uid uuid;
  staff boolean := false;
  data jsonb;
  n integer;
  skip_rows integer;
  term text;
  cat text;
  language_code text;
  owner_filter uuid;
  oldest boolean;
  row_id uuid;
  topic uuid;
  tool uuid;
begin
  if jsonb_typeof(p_args) is distinct from 'object' or length(p_args::text) > 4096 then
    raise exception 'invalid';
  end if;
  if p_action in ('me','mine','pending','editor','reports') then
    if auth.uid() is not null then
      uid := ez.viewer();
      staff := ez.is_admin();
    end if;
    if p_action = 'me' then
      return jsonb_build_object('profile', (select to_jsonb(p) from ez.profiles p where p.id = uid), 'admin', staff);
    end if;
    if uid is null then raise exception 'auth_required'; end if;
    if p_action <> 'mine' and not staff then raise exception 'forbidden'; end if;
  end if;

  n := least(50, greatest(1, coalesce((p_args->>'limit')::integer, 20)));
  skip_rows := greatest(0, (p_args->>'offset')::integer);
  oldest := coalesce(p_args->>'sort' = 'oldest', false);
  term := lower(btrim(coalesce(p_args->>'q','')));
  cat := nullif(p_args->>'category','');
  language_code := nullif(p_args->>'lang','');
  owner_filter := nullif(p_args->>'author_id','')::uuid;
  row_id := nullif(p_args->>'id','')::uuid;

  if p_action = 'profile' then
    select to_jsonb(p) into data from ez.profiles p where p.username = lower(p_args->>'username');
  elsif p_action = 'tool' then
    select to_jsonb(t) || jsonb_build_object('author',ez.author(t.author_id),
      'reply_count',(select count(*) from ez.replies r where r.tool_id = t.id and r.status = 'published')) into data
    from ez.tools t where t.slug = p_args->>'slug' and t.status = 'published';
  elsif p_action in ('tools','mine','pending') then
    select coalesce(jsonb_agg(x.item),'[]') into data from (
      select (case when p_action = 'tools' then to_jsonb(t) - array['description','changelog','permissions','screenshots']
                   else to_jsonb(t) end) || jsonb_build_object('author',ez.author(t.author_id)) as item
      from ez.tools t join ez.profiles a on a.id = t.author_id
      where ((p_action = 'tools' and t.status = 'published')
          or (p_action = 'mine' and t.author_id = uid)
          or (p_action = 'pending' and t.status = 'pending'))
        and (row_id is null or t.id = row_id)
        and (owner_filter is null or t.author_id = owner_filter)
        and (cat is null or t.category = cat)
        and (term = '' or strpos(lower(concat_ws(' ',t.title,t.summary,t.category,t.description,a.username,a.display_name)),term) > 0)
      order by case when oldest then coalesce(t.published_at,t.created_at) end asc,
               coalesce(t.published_at,t.created_at) desc, t.id
      limit n offset skip_rows
    ) x;
  elsif p_action = 'topic' then
    select to_jsonb(t) || jsonb_build_object('author',ez.author(t.author_id),
      'reply_count',(select count(*) from ez.replies r where r.topic_id = t.id and r.status = 'published'),
      'accepted_reply_offset', (
        select count(r.id) from ez.replies accepted left join ez.replies r
          on r.topic_id = t.id and r.status = 'published'
          and (r.created_at,r.id) < (accepted.created_at,accepted.id)
        where accepted.id = t.accepted_reply_id and accepted.status = 'published'
        group by accepted.id
      )) into data
    from ez.topics t where t.id = row_id and t.status = 'published';
  elsif p_action = 'topics' then
    select coalesce(jsonb_agg(x),'[]') into data from (
      select t.id,t.author_id,t.title,t.category,t.accepted_reply_id,t.created_at,t.updated_at,
        ez.author(t.author_id) as author,
        (select count(*) from ez.replies r where r.topic_id = t.id and r.status = 'published') as reply_count
      from ez.topics t
      where t.status = 'published' and (cat is null or t.category = cat)
        and (owner_filter is null or t.author_id = owner_filter)
        and (term = '' or strpos(lower(concat_ws(' ',t.title,t.body,t.category)),term) > 0)
      order by case when oldest then t.created_at end asc, t.updated_at desc, t.id
      limit n offset skip_rows
    ) x;
  elsif p_action = 'replies' then
    topic := (p_args->>'topic_id')::uuid;
    tool := (p_args->>'tool_id')::uuid;
    if num_nonnulls(topic,tool) <> 1 then raise exception 'invalid'; end if;
    if (topic is not null and not exists (select from ez.topics where id = topic and status = 'published'))
       or (tool is not null and not exists (select from ez.tools where id = tool and status = 'published')) then
      return '[]'::jsonb;
    end if;
    select coalesce(jsonb_agg(x),'[]') into data from (
      select r.*,ez.author(r.author_id) as author from ez.replies r
      where r.status = 'published' and (r.topic_id = topic or r.tool_id = tool)
      order by r.created_at, r.id limit n offset skip_rows
    ) x;
  elsif p_action = 'post' then
    select to_jsonb(p) || jsonb_build_object('author',ez.author(p.author_id),'status','published') into data
    from ez.posts p where p.slug = p_args->>'slug' and p.status in ('scheduled','published') and p.published_at <= now();
  elsif p_action in ('posts','editor') then
    select coalesce(jsonb_agg(x.item),'[]') into data from (
      select (case when p_action = 'posts' then to_jsonb(p) - 'body' else to_jsonb(p) end)
        || jsonb_build_object('author',ez.author(p.author_id), 'status',
          case when p.status = 'scheduled' and p.published_at <= now() then 'published' else p.status end) as item
      from ez.posts p
      where (p_action = 'editor' or (p.status in ('scheduled','published') and p.published_at <= now()))
        and (row_id is null or p.id = row_id)
        and (language_code is null or p.lang = language_code)
        and (owner_filter is null or p.author_id = owner_filter)
        and (cat is null or cat = any(p.tags))
        and (term = '' or strpos(lower(concat_ws(' ',p.title,p.summary,p.body,array_to_string(p.tags,' '))),term) > 0)
      order by case when oldest then coalesce(p.published_at,p.created_at) end asc,
               coalesce(p.published_at,p.created_at) desc, p.id
      limit n offset skip_rows
    ) x;
  elsif p_action = 'reports' then
    select coalesce(jsonb_agg(x),'[]') into data from (
      select f.*, case f.kind
        when 'tool' then (select to_jsonb(t) from ez.tools t where t.id = f.target_id)
        when 'topic' then (select to_jsonb(t) from ez.topics t where t.id = f.target_id)
        when 'reply' then (select to_jsonb(r) || jsonb_build_object('tool_slug', t.slug)
          from ez.replies r left join ez.tools t on t.id = r.tool_id where r.id = f.target_id)
        when 'post' then (select to_jsonb(p) || jsonb_build_object('status',
          case when p.status = 'scheduled' and p.published_at <= now() then 'published' else p.status end)
          from ez.posts p where p.id = f.target_id)
        end as target
      from ez.reports f where f.status = 'open' order by f.created_at, f.id limit n offset skip_rows
    ) x;
  else
    raise exception 'invalid';
  end if;
  return data;
exception when data_exception then
  raise exception 'invalid';
end;
$$;

create function ez.text_list(items jsonb) returns text[]
language plpgsql immutable security invoker set search_path = '' as $$
begin
  if items is null then return '{}'::text[]; end if;
  if jsonb_typeof(items) <> 'array' or exists (
    select from jsonb_array_elements(items) i where jsonb_typeof(i.value) <> 'string'
  ) then raise exception 'invalid'; end if;
  return array(select jsonb_array_elements_text(items));
end;
$$;

-- Client roles have no table write grants. This private function is the only writer.
-- It derives identities and timestamps on the server and locks rows before transitions.
create function ez.apply_edit(p_action text, p_args jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := ez.viewer();
  data jsonb;
  row_id uuid;
  topic uuid;
  tool uuid;
  answer uuid;
  state text := p_args->>'status';
  kind_name text := p_args->>'kind';
  pub_time timestamptz;
  handle text;
begin
  if uid is null then raise exception 'auth_required'; end if;
  if jsonb_typeof(p_args) is distinct from 'object' or length(p_args::text) > 250000 then
    raise exception 'invalid';
  end if;
  if p_action = 'save_profile' then
    handle := lower(btrim(p_args->>'username'));
    insert into ez.profiles as p (id,username,display_name,bio,website)
    values (uid,handle,coalesce(nullif(btrim(p_args->>'display_name'),''),handle),
      coalesce(p_args->>'bio',''),btrim(coalesce(p_args->>'website','')))
    on conflict (id) do update set username = excluded.username, display_name = excluded.display_name,
      bio = excluded.bio, website = excluded.website
    returning to_jsonb(p) into data;
    return data;
  end if;
  if not exists (select from ez.profiles p where p.id = uid) then raise exception 'profile_required'; end if;
  if p_action in ('save_post','moderate','resolve') then
    perform 1 from ez.admins where user_id = uid for share;
    if not found then raise exception 'forbidden'; end if;
  end if;
  row_id := nullif(p_args->>'id','')::uuid;

  if p_action = 'save_tool' then
    if state is null or state not in ('draft','pending') then raise exception 'invalid'; end if;
    if row_id is not null then
      perform 1 from ez.tools where id = row_id and author_id = uid and status in ('draft','rejected') for update;
      if not found then raise exception 'conflict'; end if;
    end if;
    insert into ez.tools as t
      (id,author_id,title,summary,description,category,version,url,permissions,screenshots,license,changelog,status)
    values (coalesce(row_id,gen_random_uuid()),uid,btrim(p_args->>'title'),btrim(coalesce(p_args->>'summary','')),
      coalesce(p_args->>'description',''),btrim(coalesce(p_args->>'category','')),btrim(coalesce(p_args->>'version','')),
      btrim(coalesce(p_args->>'url','')),ez.text_list(p_args->'permissions'),ez.text_list(p_args->'screenshots'),
      btrim(coalesce(p_args->>'license','')),coalesce(p_args->>'changelog',''),state)
    on conflict (id) do update set title = excluded.title, summary = excluded.summary,
      description = excluded.description, category = excluded.category, version = excluded.version,
      url = excluded.url, permissions = excluded.permissions, screenshots = excluded.screenshots,
      license = excluded.license, changelog = excluded.changelog, status = excluded.status
    where t.author_id = uid and t.status in ('draft','rejected')
    returning to_jsonb(t) into data;
    if not found then raise exception 'conflict'; end if;
  elsif p_action = 'create_topic' then
    insert into ez.topics as t (author_id,title,body,category)
    values (uid,btrim(p_args->>'title'),p_args->>'body',btrim(p_args->>'category'))
    returning to_jsonb(t) into data;
  elsif p_action = 'reply' then
    topic := (p_args->>'topic_id')::uuid;
    tool := (p_args->>'tool_id')::uuid;
    if num_nonnulls(topic,tool) <> 1 then raise exception 'invalid'; end if;
    if topic is not null then
      update ez.topics set updated_at = clock_timestamp() where id = topic and status = 'published';
    else
      perform 1 from ez.tools where id = tool and status = 'published' for share;
    end if;
    if not found then raise exception 'not_found'; end if;
    insert into ez.replies as r (author_id,topic_id,tool_id,body)
    values (uid,topic,tool,p_args->>'body') returning to_jsonb(r) into data;
  elsif p_action = 'accept' then
    topic := (p_args->>'topic_id')::uuid;
    answer := (p_args->>'reply_id')::uuid;
    perform 1 from ez.topics where id = topic and author_id = uid and status = 'published' for update;
    if not found then raise exception 'forbidden'; end if;
    if answer is not null then
      perform 1 from ez.replies where id = answer and topic_id = topic and status = 'published' for share;
      if not found then raise exception 'not_found'; end if;
    end if;
    update ez.topics t set accepted_reply_id = answer, updated_at = clock_timestamp() where id = topic
      returning to_jsonb(t) into data;
  elsif p_action = 'save_post' then
    if row_id is not null then
      select published_at into pub_time from ez.posts where id = row_id and status <> 'removed' for update;
      if not found then raise exception 'conflict'; end if;
    end if;
    if state = 'draft' then
      pub_time := null;
    elsif state = 'scheduled' then
      pub_time := (p_args->>'published_at')::timestamptz;
      if pub_time is null or pub_time <= now() then raise exception 'invalid'; end if;
    elsif state = 'published' then
      pub_time := least(pub_time,now());
    else
      raise exception 'invalid';
    end if;
    insert into ez.posts as p (id,author_id,lang,title,summary,body,tags,status,published_at)
    values (coalesce(row_id,gen_random_uuid()),uid,p_args->>'lang',btrim(p_args->>'title'),
      btrim(coalesce(p_args->>'summary','')),coalesce(p_args->>'body',''),ez.text_list(p_args->'tags'),state,pub_time)
    on conflict (id) do update set lang = excluded.lang, title = excluded.title, summary = excluded.summary,
      body = excluded.body, tags = excluded.tags, status = excluded.status, published_at = excluded.published_at
    where p.status <> 'removed'
    returning to_jsonb(p) into data;
    if not found then raise exception 'conflict'; end if;
  elsif p_action = 'report' then
    row_id := (p_args->>'target_id')::uuid;
    if kind_name = 'tool' then
      perform 1 from ez.tools where id = row_id and status = 'published' for share;
    elsif kind_name = 'topic' then
      perform 1 from ez.topics where id = row_id and status = 'published' for share;
    elsif kind_name = 'post' then
      perform 1 from ez.posts where id = row_id and status in ('published','scheduled') and published_at <= now() for share;
    elsif kind_name = 'reply' then
      perform 1 from ez.replies r where r.id = row_id and r.status = 'published'
        and (exists (select from ez.topics t where t.id = r.topic_id and t.status = 'published')
          or exists (select from ez.tools t where t.id = r.tool_id and t.status = 'published')) for share;
    else
      raise exception 'invalid';
    end if;
    if not found then raise exception 'not_found'; end if;
    insert into ez.reports (reporter_id,kind,target_id,reason)
    values (uid,kind_name,row_id,btrim(p_args->>'reason')) on conflict do nothing;
    if not found then raise exception 'duplicate_report'; end if;
  elsif p_action in ('moderate','resolve') then
    if p_action = 'resolve' then
      kind_name := 'report';
      state := 'resolved';
      update ez.reports set status = state where id = row_id and status = 'open';
    else
      row_id := (p_args->>'target_id')::uuid;
      if kind_name = 'tool' and state in ('published','rejected') then
        if state = 'published' and (p_args->'verified' is distinct from 'true'::jsonb or p_args->>'reviewed_url' is null)
          then raise exception 'verification_required'; end if;
        update ez.tools set status = state, published_at = case when state = 'published' then now() end
          where id = row_id and status = 'pending' and (state = 'rejected' or url = p_args->>'reviewed_url');
      elsif state is distinct from 'removed' then
        raise exception 'invalid';
      elsif kind_name = 'tool' then
        update ez.tools set status = state where id = row_id and status = 'published';
      elsif kind_name = 'topic' then
        update ez.topics set status = state where id = row_id and status = 'published';
      elsif kind_name = 'post' then
        update ez.posts set status = state where id = row_id and status in ('published','scheduled') and published_at <= now();
      elsif kind_name = 'reply' then
        -- Lock the parent before the reply, in the same order as acceptance.
        select topic_id into topic from ez.replies where id = row_id;
        if topic is not null then
          perform 1 from ez.topics where id = topic for update;
          update ez.topics set accepted_reply_id = null where id = topic and accepted_reply_id = row_id;
        end if;
        update ez.replies set status = state where id = row_id and status = 'published';
      else
        raise exception 'invalid';
      end if;
    end if;
    if not found then raise exception 'conflict'; end if;
    insert into ez.moderation_log(actor_id,kind,target_id,decision,note)
    values (uid,kind_name,row_id,state,coalesce(p_args->>'note',''));
  else
    raise exception 'invalid';
  end if;
  return coalesce(data,'{}'::jsonb);
exception
  when unique_violation then
    if p_action = 'save_profile' then raise exception 'username_taken'; end if;
    raise exception 'conflict';
  when foreign_key_violation then raise exception 'conflict';
  when data_exception or check_violation or not_null_violation then raise exception 'invalid';
end;
$$;

create function public.ez_write(p_action text, p_args jsonb default '{}') returns jsonb
language sql security invoker set search_path = '' as $$
  select ez.apply_edit(p_action,p_args)
$$;

-- Revoke defaults before allowing only narrowly scoped operations. No direct DML,
-- no access to moderation_log and no changes to privileges on unrelated objects.
revoke all on all tables in schema ez from public, anon, authenticated, service_role;
revoke all on all functions in schema ez from public, anon, authenticated, service_role;
revoke all on function public.ez_read(text,jsonb), public.ez_write(text,jsonb)
  from public, anon, authenticated, service_role;
grant usage on schema ez to anon, authenticated;
grant select on ez.profiles, ez.tools, ez.topics, ez.replies, ez.posts to anon, authenticated;
grant select on ez.admins, ez.reports to authenticated;
grant execute on function ez.author(uuid), public.ez_read(text,jsonb) to anon, authenticated;
grant execute on function ez.viewer(), ez.is_admin(), ez.apply_edit(text,jsonb), public.ez_write(text,jsonb)
  to authenticated;
