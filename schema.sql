-- Apply in a fresh Supabase project. Restrict all tables; server routes use service role.
create type public.verification_status as enum ('pending','approved','rejected');
create type public.match_status as enum ('waiting','matched','ended','cancelled');
create type public.friend_status as enum ('pending','accepted','declined','blocked');

create table public.student_accounts (
 id uuid primary key default gen_random_uuid(),
 student_id_hash text unique not null,
 password_hash text not null,
 department text not null,
 batch text not null,
 interests text[] not null default '{}',
 verification_status public.verification_status not null default 'pending',
 role text not null default 'student' check(role in ('student','admin')),
 created_at timestamptz not null default now(),
 reviewed_at timestamptz,
 reviewed_by uuid references public.student_accounts(id)
);

create table public.chat_sessions (
 id uuid primary key default gen_random_uuid(),
 participant_a uuid not null references public.student_accounts(id),
 participant_b uuid references public.student_accounts(id),
 status public.match_status not null default 'waiting',
 department_filter text,
 batch_filter text,
 interest_filter text,
 created_at timestamptz not null default now(),
 matched_at timestamptz,
 ended_at timestamptz,
 check(participant_b is null or participant_a<>participant_b)
);
create table public.chat_messages (
 id bigint generated always as identity primary key,
 session_id uuid not null references public.chat_sessions(id) on delete cascade,
 sender_id uuid not null references public.student_accounts(id),
 body text not null check(char_length(body) between 1 and 2000),
 created_at timestamptz not null default now()
);
create table public.friend_requests (
 id uuid primary key default gen_random_uuid(),
 requester_id uuid not null references public.student_accounts(id),
 recipient_id uuid not null references public.student_accounts(id),
 status public.friend_status not null default 'pending',
 created_at timestamptz not null default now(),
 unique(requester_id,recipient_id),
 check(requester_id<>recipient_id)
);
create table public.user_reports (
 id uuid primary key default gen_random_uuid(),
 reporter_id uuid not null references public.student_accounts(id),
 reported_id uuid not null references public.student_accounts(id),
 session_id uuid references public.chat_sessions(id),
 reason text not null,
 details text,
 created_at timestamptz not null default now(),
 reviewed_at timestamptz,
 check(reporter_id<>reported_id)
);
create index chat_sessions_waiting_idx on public.chat_sessions(status,created_at);
create index chat_messages_session_idx on public.chat_messages(session_id,created_at);

-- SECURITY: Enable RLS on every table. Do not create anon/authenticated policies.
-- These API routes use SUPABASE_SERVICE_ROLE_KEY on the server only.
-- Never expose that key to browser/client code.
alter table public.student_accounts enable row level security;
alter table public.chat_sessions enable row level security;
alter table public.chat_messages enable row level security;
alter table public.friend_requests enable row level security;
alter table public.user_reports enable row level security;
-- Create the first admin manually in a trusted SQL session only after registering:
-- UPDATE public.student_accounts SET role='admin', verification_status='approved' WHERE id='<verified-account-uuid>';
-- Student ID is stored only as a server-side HMAC digest. Never store it as password.
