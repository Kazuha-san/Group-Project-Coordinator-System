-- Baseline schema for a new Supabase project.
-- Apply only to the empty project created for this application.

create extension if not exists pgcrypto;

create table if not exists public.users (
    id uuid primary key references auth.users(id) on delete cascade,
    name text,
    email text unique,
    avatar_url text,
    github_username text,
    skills text not null default '',
    email_digest boolean not null default true,
    task_alerts boolean not null default true,
    conflict_alerts boolean not null default true,
    deadline_warnings boolean not null default true,
    two_factor boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.projects (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    description text not null default '',
    leader_id uuid not null references public.users(id) on delete restrict,
    project_type text not null default 'software',
    deadline date,
    github_repo_url text,
    drive_folder_url text,
    connectors jsonb not null default '{}'::jsonb,
    ai_context jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.project_members (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references public.projects(id) on delete cascade,
    user_id uuid not null references public.users(id) on delete cascade,
    role text not null default 'member',
    role_badge text,
    skill_description text,
    can_review boolean not null default false,
    personal_notes text,
    joined_at timestamptz not null default now(),
    unique (project_id, user_id)
);

create table if not exists public.project_workspaces (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null unique references public.projects(id) on delete cascade,
    tech_stack jsonb not null default '[]'::jsonb,
    dependencies jsonb not null default '[]'::jsonb,
    constraints jsonb not null default '[]'::jsonb,
    deliverables jsonb not null default '[]'::jsonb,
    notes text not null default '',
    updated_at timestamptz not null default now()
);

create table if not exists public.tasks (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references public.projects(id) on delete cascade,
    assigned_to uuid references public.users(id) on delete set null,
    title text not null,
    description text not null default '',
    status text not null default 'todo',
    due_date date,
    priority text not null default 'medium',
    depends_on jsonb not null default '[]'::jsonb,
    tags jsonb not null default '[]'::jsonb,
    ai_context jsonb not null default '{}'::jsonb,
    review_checklist jsonb not null default '[]'::jsonb,
    last_rejection_reason text,
    correction_deadline date,
    last_reviewed_at timestamptz,
    last_reviewed_by uuid,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.task_completions (
    id uuid primary key default gen_random_uuid(),
    task_id uuid not null references public.tasks(id) on delete cascade,
    project_id uuid not null references public.projects(id) on delete cascade,
    submitted_by uuid references public.users(id) on delete set null,
    description text not null default '',
    proof_of_work text not null default '',
    file_paths jsonb not null default '[]'::jsonb,
    status text not null default 'pending',
    verification_status text not null default 'pending',
    attempt_number integer not null default 1,
    triage_result jsonb not null default '{}'::jsonb,
    failed_paths jsonb not null default '[]'::jsonb,
    approved_by uuid references public.users(id) on delete set null,
    rejected_by uuid references public.users(id) on delete set null,
    approved_at timestamptz,
    rejected_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.review_messages (
    id uuid primary key default gen_random_uuid(),
    task_completion_id uuid not null references public.task_completions(id) on delete cascade,
    sender_id uuid references public.users(id) on delete set null,
    is_ai boolean not null default false,
    content text not null,
    created_at timestamptz not null default now()
);

create table if not exists public.conflicts (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references public.projects(id) on delete cascade,
    raised_by uuid references public.users(id) on delete set null,
    against uuid references public.users(id) on delete set null,
    task_id uuid references public.tasks(id) on delete set null,
    type text not null,
    description text not null default '',
    severity text not null default 'minor',
    status text not null default 'open',
    ai_state jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.conflict_messages (
    id uuid primary key default gen_random_uuid(),
    conflict_id uuid not null references public.conflicts(id) on delete cascade,
    sender_id uuid references public.users(id) on delete set null,
    message text not null,
    created_at timestamptz not null default now()
);

create table if not exists public.conflict_log (
    id uuid primary key default gen_random_uuid(),
    conflict_id uuid not null references public.conflicts(id) on delete cascade,
    action_taken text not null,
    action_by uuid references public.users(id) on delete set null,
    note text,
    ai_suggestion_used boolean not null default false,
    created_at timestamptz not null default now()
);

create table if not exists public.broadcasts (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references public.projects(id) on delete cascade,
    sender_id uuid references public.users(id) on delete set null,
    type text not null default 'announcement',
    title text not null,
    content text not null default '',
    pinned boolean not null default false,
    created_at timestamptz not null default now()
);

create table if not exists public.broadcast_reads (
    broadcast_id uuid not null references public.broadcasts(id) on delete cascade,
    user_id uuid not null references public.users(id) on delete cascade,
    read_at timestamptz not null default now(),
    primary key (broadcast_id, user_id)
);

create table if not exists public.whispers (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references public.projects(id) on delete cascade,
    sender_id uuid references public.users(id) on delete set null,
    receiver_id uuid references public.users(id) on delete set null,
    message text not null default '',
    file_url text,
    file_name text,
    read boolean not null default false,
    read_at timestamptz,
    created_at timestamptz not null default now()
);

create table if not exists public.notifications (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references public.users(id) on delete cascade,
    project_id uuid references public.projects(id) on delete cascade,
    type text not null,
    title text not null,
    message text not null default '',
    link text,
    read boolean not null default false,
    created_at timestamptz not null default now()
);

create table if not exists public.project_invites (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references public.projects(id) on delete cascade,
    inviter_id uuid references public.users(id) on delete set null,
    invitee_id uuid not null references public.users(id) on delete cascade,
    status text not null default 'pending',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.project_memory (
    project_id uuid primary key references public.projects(id) on delete cascade,
    realtime_context jsonb not null default '{}'::jsonb,
    periodic_context jsonb not null default '{}'::jsonb,
    realtime_updated_at timestamptz,
    periodic_updated_at timestamptz
);

create table if not exists public.project_health_snapshots (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references public.projects(id) on delete cascade,
    snapshot_date date not null,
    actual_progress numeric not null default 0,
    expected_progress numeric not null default 0,
    tasks_done integer not null default 0,
    tasks_total integer not null default 0,
    overdue_count integer not null default 0,
    velocity_score numeric not null default 0,
    health_label text not null default 'unknown',
    ai_summary text not null default '',
    raw_data jsonb not null default '{}'::jsonb,
    unique (project_id, snapshot_date)
);

create table if not exists public.ai_outputs (
    id uuid primary key default gen_random_uuid(),
    project_id uuid references public.projects(id) on delete cascade,
    type text not null,
    content jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now()
);

create table if not exists public.user_ai_usage (
    user_id uuid not null references public.users(id) on delete cascade,
    agent_name text not null,
    date date not null,
    call_count integer not null default 0,
    primary key (user_id, agent_name, date)
);

create table if not exists public.agent_cooldowns (
    user_id uuid not null references public.users(id) on delete cascade,
    agent_name text not null,
    project_id uuid references public.projects(id) on delete cascade,
    last_called_at timestamptz not null default now(),
    primary key (user_id, agent_name)
);

create table if not exists public.scheduler_locks (
    job_name text primary key,
    owner_token uuid not null,
    lease_until timestamptz not null
);

create table if not exists public.task_reports (
    id uuid primary key default gen_random_uuid(),
    task_id uuid not null references public.tasks(id) on delete cascade,
    project_id uuid not null references public.projects(id) on delete cascade,
    submitted_by uuid references public.users(id) on delete set null,
    submitted_at timestamptz not null default now(),
    description text not null default '',
    files jsonb not null default '[]'::jsonb
);

create table if not exists public.connector_chat_messages (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references public.projects(id) on delete cascade,
    user_id uuid references public.users(id) on delete set null,
    role text not null,
    message text not null,
    created_at timestamptz not null default now()
);

create index if not exists idx_projects_leader_id on public.projects(leader_id);
create index if not exists idx_project_members_user_id on public.project_members(user_id);
create index if not exists idx_tasks_project_status on public.tasks(project_id, status);
create index if not exists idx_tasks_assigned_to on public.tasks(assigned_to);
create index if not exists idx_task_completions_project_created on public.task_completions(project_id, created_at desc);
create index if not exists idx_conflicts_project_status on public.conflicts(project_id, status);
create index if not exists idx_conflict_messages_conflict_created on public.conflict_messages(conflict_id, created_at desc);
create index if not exists idx_conflict_log_conflict_created on public.conflict_log(conflict_id, created_at desc);
create index if not exists idx_broadcasts_project_created on public.broadcasts(project_id, created_at desc);
create index if not exists idx_whispers_project_created on public.whispers(project_id, created_at desc);
create index if not exists idx_notifications_user_created on public.notifications(user_id, created_at desc);
create index if not exists idx_project_invites_invitee_status on public.project_invites(invitee_id, status);
create index if not exists idx_ai_outputs_project_type_created on public.ai_outputs(project_id, type, created_at desc);
create index if not exists idx_ai_outputs_created_at on public.ai_outputs(created_at);
create index if not exists idx_task_reports_task_submitted on public.task_reports(task_id, submitted_at desc);

create or replace function public.is_project_member(target_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
    select exists (
        select 1
        from public.project_members pm
        where pm.project_id = target_project_id
          and pm.user_id = (select auth.uid())
    );
$$;

create or replace function public.is_project_leader(target_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
    select exists (
        select 1
        from public.projects p
        where p.id = target_project_id
          and p.leader_id = (select auth.uid())
    );
$$;

revoke all on function public.is_project_member(uuid) from public;
revoke all on function public.is_project_leader(uuid) from public;
grant execute on function public.is_project_member(uuid) to authenticated;
grant execute on function public.is_project_leader(uuid) to authenticated;

create or replace function public.cleanup_expired_ai_outputs()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
    deleted_count integer;
begin
    delete from public.ai_outputs
    where created_at < now() - interval '90 days';
    get diagnostics deleted_count = row_count;
    return deleted_count;
end;
$$;

revoke all on function public.cleanup_expired_ai_outputs() from public, anon, authenticated;
grant execute on function public.cleanup_expired_ai_outputs() to service_role;

create or replace function public.acquire_scheduler_lock(
    p_job_name text,
    p_owner_token uuid,
    p_lease_seconds integer default 900
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
    lock_acquired boolean;
begin
    insert into public.scheduler_locks(job_name, owner_token, lease_until)
    values (p_job_name, p_owner_token, now() + make_interval(secs => p_lease_seconds))
    on conflict (job_name) do update
        set owner_token = excluded.owner_token,
            lease_until = excluded.lease_until
        where public.scheduler_locks.lease_until < now()
           or public.scheduler_locks.owner_token = excluded.owner_token
    returning true into lock_acquired;
    return coalesce(lock_acquired, false);
end;
$$;

create or replace function public.release_scheduler_lock(
    p_job_name text,
    p_owner_token uuid
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
    released boolean;
begin
    delete from public.scheduler_locks
    where job_name = p_job_name
      and owner_token = p_owner_token
    returning true into released;
    return coalesce(released, false);
end;
$$;

revoke all on function public.acquire_scheduler_lock(text, uuid, integer) from public, anon, authenticated;
revoke all on function public.release_scheduler_lock(text, uuid) from public, anon, authenticated;
grant execute on function public.acquire_scheduler_lock(text, uuid, integer) to service_role;
grant execute on function public.release_scheduler_lock(text, uuid) to service_role;

create or replace function public.purge_expired_ai_outputs_on_insert()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
    perform public.cleanup_expired_ai_outputs();
    return null;
end;
$$;

drop trigger if exists ai_outputs_purge_expired on public.ai_outputs;
create trigger ai_outputs_purge_expired
after insert on public.ai_outputs
for each statement execute function public.purge_expired_ai_outputs_on_insert();

create or replace function public.create_project_workspace()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
    insert into public.project_workspaces(project_id)
    values (new.id)
    on conflict (project_id) do nothing;
    return new;
end;
$$;

drop trigger if exists projects_create_workspace on public.projects;
create trigger projects_create_workspace
after insert on public.projects
for each row execute function public.create_project_workspace();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();

drop trigger if exists conflicts_set_updated_at on public.conflicts;
create trigger conflicts_set_updated_at
before update on public.conflicts
for each row execute function public.set_updated_at();

alter table public.users enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.project_workspaces enable row level security;
alter table public.tasks enable row level security;
alter table public.task_completions enable row level security;
alter table public.review_messages enable row level security;
alter table public.conflicts enable row level security;
alter table public.conflict_messages enable row level security;
alter table public.conflict_log enable row level security;
alter table public.broadcasts enable row level security;
alter table public.broadcast_reads enable row level security;
alter table public.whispers enable row level security;
alter table public.notifications enable row level security;
alter table public.project_invites enable row level security;
alter table public.project_memory enable row level security;
alter table public.project_health_snapshots enable row level security;
alter table public.ai_outputs enable row level security;
alter table public.user_ai_usage enable row level security;
alter table public.agent_cooldowns enable row level security;
alter table public.scheduler_locks enable row level security;
alter table public.task_reports enable row level security;
alter table public.connector_chat_messages enable row level security;

create policy "users_select_self_or_project_peers"
on public.users for select to authenticated
using (
    id = (select auth.uid())
    or exists (
        select 1
        from public.project_members mine
        join public.project_members peer on peer.project_id = mine.project_id
        where mine.user_id = (select auth.uid())
          and peer.user_id = users.id
    )
);
create policy "users_update_self"
on public.users for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy "projects_select_members"
on public.projects for select to authenticated
using (public.is_project_member(id) or leader_id = (select auth.uid()));
create policy "projects_delete_leader"
on public.projects for delete to authenticated
using (leader_id = (select auth.uid()));

create policy "project_members_select_project_members"
on public.project_members for select to authenticated
using (public.is_project_member(project_id) or user_id = (select auth.uid()));

create policy "project_workspaces_select_project_members"
on public.project_workspaces for select to authenticated
using (public.is_project_member(project_id));

create policy "tasks_select_project_members"
on public.tasks for select to authenticated
using (public.is_project_member(project_id));

create policy "task_completions_select_project_members"
on public.task_completions for select to authenticated
using (public.is_project_member(project_id));

create policy "review_messages_select_project_members"
on public.review_messages for select to authenticated
using (
    exists (
        select 1
        from public.task_completions tc
        where tc.id = task_completion_id
          and public.is_project_member(tc.project_id)
    )
);

create policy "conflicts_select_project_members"
on public.conflicts for select to authenticated
using (public.is_project_member(project_id));

create policy "conflict_messages_select_project_members"
on public.conflict_messages for select to authenticated
using (
    exists (
        select 1 from public.conflicts c
        where c.id = conflict_id and public.is_project_member(c.project_id)
    )
);

create policy "conflict_log_select_project_members"
on public.conflict_log for select to authenticated
using (
    exists (
        select 1 from public.conflicts c
        where c.id = conflict_id and public.is_project_member(c.project_id)
    )
);

create policy "broadcasts_select_project_members"
on public.broadcasts for select to authenticated
using (public.is_project_member(project_id));

create policy "broadcast_reads_select_own"
on public.broadcast_reads for select to authenticated
using (user_id = (select auth.uid()));

create policy "whispers_select_project_participants"
on public.whispers for select to authenticated
using (
    public.is_project_member(project_id)
    and (sender_id = (select auth.uid()) or receiver_id = (select auth.uid()))
);

create policy "notifications_select_own"
on public.notifications for select to authenticated
using (user_id = (select auth.uid()));

create policy "project_invites_select_participant"
on public.project_invites for select to authenticated
using (
    invitee_id = (select auth.uid())
    or public.is_project_leader(project_id)
);

create policy "connector_chat_messages_select_project_members"
on public.connector_chat_messages for select to authenticated
using (public.is_project_member(project_id));

-- Private application/AI tables intentionally have no authenticated policies.
-- Backend requests use the service-role key and continue to be authorized in code.

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = excluded.public;

create policy "avatar_images_are_public"
on storage.objects for select
using (bucket_id = 'avatars');
create policy "users_upload_own_avatar"
on storage.objects for insert to authenticated
with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = 'avatars'
    and (storage.foldername(name))[2] = (select auth.uid())::text
);
create policy "users_update_own_avatar"
on storage.objects for update to authenticated
using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = 'avatars'
    and (storage.foldername(name))[2] = (select auth.uid())::text
)
with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = 'avatars'
    and (storage.foldername(name))[2] = (select auth.uid())::text
);
create policy "users_delete_own_avatar"
on storage.objects for delete to authenticated
using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = 'avatars'
    and (storage.foldername(name))[2] = (select auth.uid())::text
);
