# Serwer OstavDesk (Supabase)

Plik `desk.sql` tworzy w istniejącym projekcie Supabase osobny schemat `desk`:
konta firm, role, zaproszenia, sesje, synchronizację danych i zdjęcia (limit 150 MB na firmę).
Nie zmienia tabel gry ani kont Supabase Auth. Można go uruchomić wiele razy.

Uruchomienie: Supabase → projekt → SQL Editor → New query → wklej całą zawartość `desk.sql` → Run.

Test lokalny: `psql -f supabase/desk.sql` na bazie z rolami `anon`, `authenticated` i rozszerzeniem `pgcrypto` w schemacie `extensions`.

## Panel zarządzania (zespół OstavDesk)

Panel jest tylko na stronie, pod adresem `/panel/`. Aplikacja go nie zawiera.
Pierwsze uruchomienie `desk.sql` pokazuje na końcu jednorazowy kod (24 h). W panelu: „Mam kod z bazy”. Tak powstaje główne konto.
Nowy kod, także gdy zapomnisz hasła: `select desk.owner_setup_code();` w SQL Editor. Kodu nie udostępniaj nikomu.
Główny zarządzający dodaje kolejne osoby w panelu. Firmy nie rejestrują się same: tworzy je zespół i wysyła link.
