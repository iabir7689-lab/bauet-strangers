-- BAUET STRANGERS chat upgrades. Run once in Supabase SQL Editor.
alter table public.chat_messages add column if not exists read_at timestamptz;
alter table public.chat_messages add column if not exists message_type text not null default 'text' check (message_type in ('text','image'));
alter table public.student_accounts add column if not exists avatar_id text not null default 'spark';
create table if not exists public.chat_reactions (
 id bigint generated always as identity primary key,
 message_id bigint not null references public.chat_messages(id) on delete cascade,
 user_id uuid not null references public.student_accounts(id) on delete cascade,
 reaction text not null check (reaction in ('❤️','😂','😮','😢','🔥','👍','🥰')),
 created_at timestamptz not null default now(),
 unique(message_id,user_id)
);
create index if not exists chat_reactions_message_idx on public.chat_reactions(message_id);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('chat-images','chat-images',true,5242880,array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public=true,file_size_limit=5242880,allowed_mime_types=excluded.allowed_mime_types;