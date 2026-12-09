-- Daily Reel (supabase/functions/daily-reel): runs every 10 minutes; the function itself posts once a day from 14:30
-- Amsterdam time. Needs public.ig_state from supabase/birthday_bot.sql (already run).
-- Run this AFTER the daily-reel function is deployed. Paste into Supabase -> SQL Editor -> Run. Safe to run more than once.
select cron.unschedule(jobid) from cron.job where jobname = 'daily-reel';
select cron.schedule('daily-reel', '*/10 * * * *', $$
  select net.http_post(
    url := 'https://yujhjepukzdahsppntua.supabase.co/functions/v1/daily-reel',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl1amhqZXB1a3pkYWhzcHBudHVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk2NDMzNDcsImV4cCI6MjEwNTIxOTM0N30.YIOdtL7tJnNLPFPy19QuXe6w3Dcnz6Xedw0tFGdV_CE"}'::jsonb,
    body := '{}'::jsonb,
    timeout_milliseconds := 150000)
$$);
-- To stop it:  select cron.unschedule('daily-reel');
