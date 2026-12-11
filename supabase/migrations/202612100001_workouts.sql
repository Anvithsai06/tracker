begin;
create table public.workspaces(
 owner uuid primary key references auth.users on delete cascade,
 version bigint not null default 0 check(version>=0),profile jsonb,active jsonb
);
create table public.sessions(
 owner uuid references public.workspaces on delete cascade,
 id text check(length(id) between 1 and 160),version bigint not null,doc jsonb not null,
 primary key(owner,id)
);
create index session_delta on public.sessions(owner,version);
create table public.receipts(
 owner uuid references public.workspaces on delete cascade,
 op text check(length(op) between 1 and 300),digest bytea not null, primary key(owner,op)
);
create table public.catalog(id text primary key,doc jsonb not null);
alter table public.workspaces enable row level security;
alter table public.sessions enable row level security;
alter table public.receipts enable row level security;
alter table public.catalog enable row level security;
revoke all on public.workspaces,public.sessions,public.receipts,public.catalog from public,anon,authenticated;
grant select on public.workspaces,public.sessions,public.catalog to authenticated;
create policy self_workspace on public.workspaces for select to authenticated using(owner=(select auth.uid()));
create policy self_sessions on public.sessions for select to authenticated using(owner=(select auth.uid()));
create policy read_catalog on public.catalog for select to authenticated using(true);
create view public.completed_sets with(security_invoker=true) as
 select owner,id as session_id,i->'target'->>'exercise' as exercise_id,s as details
 from public.sessions cross join lateral jsonb_array_elements(doc->'items') i
 cross join lateral jsonb_array_elements(i->'sets') s where s->>'status'='done';
grant select on public.completed_sets to authenticated;
create function public.sync_workouts(expected_owner uuid,base_version bigint,operation text,payload jsonb)
 returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); w public.workspaces; previous bytea; fingerprint bytea;
 h jsonb; mismatch boolean:=false; delta jsonb;
begin
 if u is null or u is distinct from expected_owner then raise exception 'identity mismatch'; end if;
 insert into public.workspaces(owner) values(u) on conflict do nothing;
 select * into strict w from public.workspaces where owner=u for update;
 if base_version is null or base_version<0 or base_version>w.version then raise exception 'invalid version'; end if;
 if operation is not null then
  fingerprint:=sha256(convert_to(jsonb_build_array(base_version,payload)::text,'UTF8'));
  select digest into previous from public.receipts where owner=u and op=operation;
  if found then
   if previous<>fingerprint then raise exception 'receipt mismatch'; end if;
  elsif w.version<>base_version then mismatch:=true;
  else
   if (jsonb_typeof(payload->'profile')='object' and length(payload->'profile'->>'name') between 1 and 48
       and jsonb_typeof(payload->'active') in ('null','object') and jsonb_typeof(payload->'history')='array') is not true
       then raise exception 'invalid payload'; end if;
   w.version:=w.version+1;
   for h in select value from jsonb_array_elements(payload->'history') loop
    if (jsonb_array_length(h->'items')>0 and (h->>'end')::bigint >= (h->>'start')::bigint) is not true
     or exists(select from jsonb_array_elements(h->'items') i where coalesce(jsonb_array_length(i->'sets'),0)=0
       or not exists(select from public.catalog c where c.id=i->'target'->>'exercise' and c.id like 'v1-%')
       or exists(select from jsonb_array_elements(i->'sets') s where
        (s->>'status'='done' and (s->>'kg')::numeric between 0 and 999 and (s->>'reps')::integer between 1 and 999
         and (s->>'completedAt')::bigint between (h->>'start')::bigint and (h->>'end')::bigint) is not true))
     then raise exception 'invalid history'; end if;
    insert into public.sessions values(u,h->>'id',w.version,h) on conflict do nothing;
    if not found and not exists(select from public.sessions where owner=u and id=h->>'id' and doc=h) then raise exception 'session mismatch'; end if;
   end loop;
   if exists(select from public.sessions where owner=u and id=payload->'active'->>'id') then raise exception 'session completed';end if;
   update public.workspaces set version=w.version,profile=payload->'profile',active=nullif(payload->'active','null'::jsonb)
    where owner=u returning * into w;
   insert into public.receipts values(u,operation,fingerprint);
  end if;
 end if;
 select coalesce(jsonb_agg(doc order by version,id),'[]') into delta from public.sessions where owner=u and version>base_version;
 return jsonb_build_object('cursor',w.version,'conflict',mismatch,'profile',w.profile,'active',w.active,'history',delta);
end $$;
revoke all on function public.sync_workouts(uuid,bigint,text,jsonb) from public,anon;
grant execute on function public.sync_workouts(uuid,bigint,text,jsonb) to authenticated;
commit;
