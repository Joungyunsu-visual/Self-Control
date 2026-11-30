-- 로그인한 사용자(authenticated)에게 표 접근 권한 부여.
-- 실제로 어떤 행을 볼 수 있는지는 RLS(user_id = auth.uid())가 막는다. anon(비로그인)은 권한 없음.
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
