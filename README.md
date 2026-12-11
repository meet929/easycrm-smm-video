# easyCRM SMM — сборка Reels

Этот репозиторий собирает короткие видео для Instagram (Reels) по команде из Google-таблицы «SMM-агент easyCRM».

Как работает: Google Apps Script отправляет сценарий → GitHub Actions озвучивает его через Gemini TTS, рисует слайды
в фирменных дизайнах, накладывает субтитры и собирает MP4 1080×1920 → видео публикуется на GitHub Pages
(`site/videos/…`), откуда его забирает Instagram.

Настройка (один раз):
1. Settings → Secrets and variables → Actions → New repository secret: `GEMINI_API_KEY` = ключ Gemini.
2. Settings → Pages → Source: **GitHub Actions**.
3. Fine-grained token с правом Actions: Read and write на этот репозиторий → в лист «Настройки» как `github_token`.
