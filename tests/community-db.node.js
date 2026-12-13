// Only an in-memory database. This test never accepts a connection string.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'

const sql = await readFile(new URL('../supabase/migrations/20261213200634_ez4dev_community.sql', import.meta.url), 'utf8')

test('Community migration and authorization on ephemeral PostgreSQL', async t => {
  const db = new PGlite()
  t.after(() => db.close())
  const one = async (query, args) => (await db.query(query, args)).rows[0]?.v
  const read = (action, args = {}) => one('select public.ez_read($1,$2) as v', [action, JSON.stringify(args)])
  const write = (action, args = {}) => one('select public.ez_write($1,$2) as v', [action, JSON.stringify(args)])
  const [owner, other, admin] = [randomUUID(), randomUUID(), randomUUID()]
  async function login(id) {
    await db.exec('reset role')
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id || ''])
    await db.exec(id ? 'set role authenticated' : 'set role anon')
  }
  // Minimal stand-ins for the roles and Auth claims installed by Supabase.
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role;
    create schema auth;
    create table auth.users (id uuid primary key, is_anonymous boolean default false,
      deleted_at timestamptz, banned_until timestamptz);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
    $$;
    grant usage on schema auth to anon, authenticated;
  `)
  await db.exec(sql)
  assert.equal(await one("select count(*) as v from pg_tables where schemaname='ez' and rowsecurity"), 8)
  assert.equal(await one("select count(*) as v from pg_policies where schemaname='ez'"), 12)
  for (const table of ['profiles','admins','tools','topics','replies','posts','reports','moderation_log']) {
    assert.equal(await one('select count(*) as v from ez.' + table), 0)
    for (const role of ['anon','authenticated']) {
      assert.equal(await one("select has_table_privilege($1,$2,'INSERT,UPDATE,DELETE,TRUNCATE') as v",[role,'ez.'+table]),false)
    }
  }
  for (const id of [owner, other, admin]) await db.query('insert into auth.users(id) values ($1)',[id])
  await db.query('insert into ez.admins(user_id) values ($1)',[admin])
  const item = {title:'x', summary:'test',description:'text',category:'Data',version:'1',url:'https://example.invalid/test',license:'MIT',status:'pending'}
  let tool, topic, answer, post
  await t.test('anonymous and unprofiled callers', async () => {
    await login()
    for (const section of ['tools','topics','posts']) assert.deepEqual(await read(section),[])
    for (const section of ['mine','pending','editor','reports']) await assert.rejects(read(section), /auth_required/)
    await assert.rejects(write('save_profile',{username:'anon'}),/permission denied/)
    await assert.rejects(db.query('select * from ez.admins'),/permission denied/)
    for (const [i,id] of [owner,other,admin].entries()) {
      await login(id)
      await assert.rejects(write('save_tool',item),/profile_required/)
      assert.equal((await write('save_profile',{username:'user_'+i, id:other,admin:true})).id,id)
      assert.equal((await read('me')).admin,id===admin)
    }
    await assert.rejects(write('save_profile',{username:'user_0'}),/username_taken/)
    assert.deepEqual(Object.keys(await read('profile',{username:'user_0'})).sort(), ['bio','display_name','id','username','website'])
  })
  await t.test('draft isolation, reviewed destination and publication', async () => {
    await login(owner)
    await assert.rejects(write('save_tool',{...item,status:'published'}), /invalid/)
    for (const url of ['http://example.invalid','javascript:alert(1)','https://127.0.0.1/','https://user@example.invalid']) {
      await assert.rejects(write('save_tool',{...item,url}),/invalid/)
    }
    tool = await write('save_tool',{title:'a',status:'draft'})
    assert.equal((await read('mine')).length,1)
    await login(other)
    assert.equal(await one('select count(*) as v from ez.tools'),0)
    await assert.rejects(write('save_tool',{...item,id:tool.id}),/conflict/)
    await assert.rejects(write('moderate',{}),/forbidden/)
    await login(admin)
    assert.equal(await one('select count(*) as v from ez.tools'),0)
    await login(owner)
    await write('save_tool',{...item,id:tool.id})
    await assert.rejects(write('save_tool',{...item,id:tool.id}),/conflict/)
    await login()
    assert.equal(await read('tool',{slug:tool.slug}),null)
    await login(admin)
    assert.equal((await read('pending'))[0].id,tool.id)
    const decision = {kind:'tool',target_id:tool.id,status:'published'}
    await write('moderate',{...decision,status:'rejected'})
    await login(owner)
    await write('save_tool',{...item,id:tool.id})
    await login(admin)
    await assert.rejects(write('moderate',decision),/verification_required/)
    await assert.rejects(write('moderate',{...decision,verified:true,reviewed_url:item.url+'x'}),/conflict/)
    await write('moderate',{...decision,verified:true,reviewed_url:item.url})
    await login()
    assert.equal((await read('tool',{slug:tool.slug})).url,item.url)
    assert.equal((await read('tools',{author_id:owner})).length,1)
  })
  await t.test('forum acceptance is limited to the topic owner and same parent', async () => {
    await login(owner)
    const data = {title:'abc',body:'text',category:'Data'}
    topic = await write('create_topic',data)
    const second = await write('create_topic',data)
    await login(other)
    answer = await write('reply',{topic_id:topic.id,body:'response'})
    const comment = await write('reply',{tool_id:tool.id,body:'comment'})
    const accept = {topic_id:topic.id,reply_id:answer.id}
    await assert.rejects(write('accept',accept),/forbidden/)
    await login(owner)
    await assert.rejects(write('accept',{...accept,topic_id:second.id}),/not_found/)
    await assert.rejects(write('accept',{...accept,reply_id:comment.id}),/not_found/)
    await write('accept',accept)
    await login()
    assert.equal((await read('topic',{id:topic.id})).accepted_reply_offset,0)
    assert.equal((await read('topics',{limit:1})).length,1)
    assert.equal((await read('replies',{topic_id:topic.id}))[0].id,answer.id)
  })
  await t.test('editor and time-based visibility', async () => {
    const data = {title:'a',body:'b',summary:'c',lang:'tr',tags:['db'],status:'draft'}
    await login(owner)
    await assert.rejects(write('save_post',data),/forbidden/)
    await assert.rejects(read('editor'),/forbidden/)
    await login(admin)
    post = await write('save_post',data)
    await write('save_post',{...data,id:post.id,status:'scheduled',published_at:'2099-01-01T00:00:00Z'})
    await login(other)
    assert.deepEqual(await read('posts'),[])
    assert.equal(await one('select count(*) as v from ez.posts'),0)
    await login(admin)
    await write('save_post',{...data,id:post.id,status:'published'})
    await login()
    assert.deepEqual(await read('posts',{lang:'en'}),[])
    assert.equal((await read('posts',{lang:'tr'}))[0].id,post.id)
    assert.equal((await read('post',{slug:post.slug})).body,data.body)
  })
  await t.test('reports, removals and inaccessible moderation history', async () => {
    await login(other)
    const kinds = {tool,topic,reply:answer,post}
    for (const [kind,target] of Object.entries(kinds)) {
      const data = {kind,target_id:target.id,reason:'test'}
      await write('report',data)
      await assert.rejects(write('report',data), /duplicate_report/)
    }
    await assert.rejects(read('reports'),/forbidden/)
    assert.equal(await one('select count(*) as v from ez.reports'),0)
    await login(admin)
    const queue = await read('reports')
    assert.equal(queue.length,4)
    for (const kind of ['reply','topic','post','tool']) {
      await write('moderate',{kind,target_id:kinds[kind].id,status:'removed'})
      if (kind==='reply') assert.equal((await read('topic',{id:topic.id})).accepted_reply_id,null)
      await write('resolve',{id:queue.find(r=>r.kind===kind).id})
    }
    assert.deepEqual(await read('reports'),[])
    await assert.rejects(db.query('select * from ez.moderation_log'),/permission denied/)
    await login()
    assert.deepEqual(await read('replies',{tool_id:tool.id}),[])
    assert.equal(await read('topic',{id:topic.id}),null)
    assert.equal(await read('post',{slug:post.slug}),null)
    assert.equal(await one('select count(*) as v from ez.replies'),0)
    await db.exec('reset role')
    assert.equal(await one('select count(*) as v from ez.moderation_log'),10)
    await db.query("update auth.users set banned_until='infinity' where id=$1",[admin])
    await login(admin)
    await assert.rejects(write('create_topic',{}),/auth_required/)
    await assert.rejects(read('editor'),/auth_required/)
  })
})
