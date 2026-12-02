set search_path = pay_transparency;

alter table pay_transparency_report
    add column company_address_override varchar(1000);

alter table report_history
    add column company_address_override varchar(1000);

comment on column pay_transparency_report.company_address_override is
    'Optional report-specific company address override. NULL if is intended to use the company address.';
comment on column report_history.company_address_override is
    'Optional report-specific company address override. NULL if is intended to use the company address.';
