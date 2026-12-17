-- Cache JWT lookup once per statement to avoid per-row auth function evaluation.
alter policy own_profile on public.profiles
  using (id = (select auth.uid()) and coalesce((select auth.jwt())->>'is_anonymous', 'false') = 'false');
alter policy own_owner_membership on public.owners
  using (user_id = (select auth.uid()) and coalesce((select auth.jwt())->>'is_anonymous', 'false') = 'false');
alter policy own_enrollment on public.enrollments
  using (user_id = (select auth.uid()) and coalesce((select auth.jwt())->>'is_anonymous', 'false') = 'false');
