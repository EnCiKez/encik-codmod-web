# COD MOD by EnCiK - strona WWW

## Uruchomienie
1. Uzupełnij `public/config.json` (IP, port, linki, kontakt). Puste pole = przycisk wyłączony.
2. Wgraj **zawartość** folderu `public/` na hosting z PHP 8.
3. Hosting musi pozwalać na połączenia UDP do serwera gry (inaczej status będzie offline).

Bez PHP (np. GitHub Pages) strona działa, ale nie pokazuje liczby graczy.

Plik `config.json` jest publiczny. Nie wpisuj w nim haseł.

## Lokalnie
    php -S localhost:8000 -t public

## Test statusu
    python3 tests/test_status.py

## Po ustaleniu domeny
W `public/index.html` zmień `og:image` na pełny adres i dodaj `<link rel="canonical">`.
