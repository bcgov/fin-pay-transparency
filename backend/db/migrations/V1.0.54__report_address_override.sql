set search_path = pay_transparency;

alter table pay_transparency_report
    add column company_address_override jsonb;

alter table report_history
    add column company_address_override jsonb;

comment on column pay_transparency_report.company_address_override is
    'Optional report-specific company address override stored as a JSON object.';
comment on column report_history.company_address_override is
    'Optional report-specific company address override stored as a JSON object.';
