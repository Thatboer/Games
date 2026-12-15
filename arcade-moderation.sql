-- Apply after the Arcade social schema. These controls run from a database-admin session.
begin;

create table if not exists arcade_social.report_reviews (
 report_id uuid primary key references arcade_social.reports(id) on delete cascade,
 decision text not null check (decision in ('reviewed', 'dismissed')),
 reviewed_by name not null,
 reviewed_at timestamptz not null default clock_timestamp()
);

alter table arcade_social.report_reviews enable row level security;
revoke all on arcade_social.report_reviews from public, anon, authenticated;

create or replace function arcade_social.pending_reports()
returns table (
 report_id uuid,
 reporter_alias text,
 reported_alias text,
 source_id uuid,
 kind text,
 reason text,
 reported_at timestamptz
)
language sql stable security invoker set search_path='' as $$
 select report.id, reporter.alias, reported.alias, report.source,
        report.kind, report.reason, report.created
 from arcade_social.reports as report
 join arcade_social.profiles as reporter on reporter.uid=report.reporter
 join arcade_social.profiles as reported on reported.uid=report.target
 where report.status='pending'
 order by report.created, report.id
 limit 100
$$;

create or replace function arcade_social.review_report(report_id uuid, decision text)
returns boolean
language plpgsql security invoker set search_path='' as $$
begin
 if decision is null or decision not in ('reviewed', 'dismissed') then
  raise exception 'Invalid report decision';
 end if;

 update arcade_social.reports
 set status=decision
 where id=report_id and status='pending';

 if not found then
  return false;
 end if;

 insert into arcade_social.report_reviews(report_id, decision, reviewed_by)
 values(report_id, decision, current_user);
 return true;
end
$$;

revoke all on function arcade_social.pending_reports() from public, anon, authenticated;
revoke all on function arcade_social.review_report(uuid, text) from public, anon, authenticated;

commit;
