-- Birthday bot (supabase/functions/birthday-replies): what it has already answered, its renewed Instagram token,
-- and the schedule that runs it every 10 minutes.
-- Run this AFTER the birthday-replies function is deployed. Paste into Supabase -> SQL Editor -> Run. Safe to run more than once.

create table if not exists public.ig_replies (
  comment_id text not null,
  dry        boolean not null default false,   -- true = test run, nothing was posted
  media_id   text,
  comment    text,
  reply      text,                              -- null = the comment had no date, so it was skipped
  created_at timestamptz not null default now(),
  primary key (comment_id, dry)
);
create table if not exists public.ig_state (
  key        text primary key,
  value      text,
  updated_at timestamptz not null default now()
);
alter table public.ig_replies enable row level security;
alter table public.ig_state enable row level security;
revoke all on public.ig_replies, public.ig_state from anon, authenticated;

create extension if not exists pg_net;

-- every 10 minutes (the anon key below is the public one the website already uses)
select cron.unschedule(jobid) from cron.job where jobname = 'birthday-replies';
select cron.schedule('birthday-replies', '*/10 * * * *', $$
  select net.http_post(
    url := 'https://yujhjepukzdahsppntua.supabase.co/functions/v1/birthday-replies',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl1amhqZXB1a3pkYWhzcHBudHVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk2NDMzNDcsImV4cCI6MjEwNTIxOTM0N30.YIOdtL7tJnNLPFPy19QuXe6w3Dcnz6Xedw0tFGdV_CE"}'::jsonb,
    body := '{}'::jsonb,
    timeout_milliseconds := 150000)
$$);

-- To see what the bot did (or would do, in test mode):
--   select created_at, dry, comment, reply from public.ig_replies order by created_at desc limit 50;
-- To stop it:
--   select cron.unschedule('birthday-replies');
