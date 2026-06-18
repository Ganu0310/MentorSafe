# Seed Data Policy

This directory intentionally contains no fabricated production records.

- Place sourced, manually verified resource CSV files under `verified/`.
- Every row must match the template in `women_safety_project_docs/extras/Example_MongoDB_Safety_Resource_CSV_Template.csv`.
- The importer accepts only `verificationStatus=VERIFIED` and complete source metadata.
- In production, each source URL is checked before import.
- Duplicate rows are skipped by `sourceUrl + name + city`.
- Set `SEED_VERIFIED_BY` to an active admin user ID before importing.
- Any future local fixtures must live under `test-only/`, carry an explicit `TEST_ONLY` marker, and must never be imported by the verified-resource command.
