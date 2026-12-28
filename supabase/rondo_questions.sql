-- Rondo: (re)loads the questions from the site's own Duels bank. Run after rondo.sql, and again whenever the bank has grown.
-- Expected result: one line like "120 questions, 11000 answers".
create extension if not exists http with schema extensions;
select extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '20000');
select public.rondo_fill((select content::jsonb from extensions.http_get('https://unicornergame.lol/duel/bank.json')));
