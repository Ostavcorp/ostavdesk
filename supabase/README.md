# Serwer OstavDesk (Supabase)

Plik `desk.sql` tworzy w istniejącym projekcie Supabase osobny schemat `desk`:
konta firm, role, zaproszenia, sesje, synchronizację danych i zdjęcia (limit 150 MB na firmę).
Nie zmienia tabel gry ani kont Supabase Auth. Można go uruchomić wiele razy.

Uruchomienie: Supabase → projekt → SQL Editor → New query → wklej całą zawartość `desk.sql` → Run.

Test lokalny: `psql -f supabase/desk.sql` na bazie z rolami `anon`, `authenticated` i rozszerzeniem `pgcrypto` w schemacie `extensions`.
