# CTW Launcher

Кастомный лаунчер сервера **CTW (CreateTheWorld)**: вход только через аккаунт сайта,
своя сборка модов, привязка ника к аккаунту. Electron 31 + React 18 + Vite 5 + TypeScript.

Карта кода и правила для агента — в [AGENTS.md](./AGENTS.md).

## Быстрый старт

```bash
npm install
npm run dev      # tsc watch + vite + electron (ждёт 5173 и dist)
npm run build    # shared → main → preload → renderer → dist/
npm run pack     # build + electron-builder → out/
```

> **Важно:** `dist/main/index.js` — это точка входа Electron, а не Node.js-сервер.
> Запускай лаунчер через `npm start`, `npm run dev` или `CTW Launcher.exe`.
> Если всё же выполнить `node dist/main/index.js`, `electronGuard` сам перезапустит
> приложение под правильным Electron вместо падения на `app.getPath`.

Установщик: `out/CTW Launcher Setup <version>.exe`.

Скриншоты интерфейса без ручных кликов:

```powershell
$env:SHOT='mods'; electron.exe tools/shot   # login | onboarding | home | mods | settings | install
```

Стенд поднимает `app://ctw` с мок-API и кладёт PNG в `tools/shot/out/` — заодно проверяет,
что протокол, CSP и шрифты живы после правок.

## Что где лежит

| Путь | Назначение |
|------|------------|
| `packages/renderer/src/pages` | экраны: `Login`, `Onboarding`, `Home`, `Mods`, `Settings` |
| `packages/renderer/src/components` | `TitleBar`, `Layout`, `UpdateBanner`, `ConnectionStatus`, кнопки |
| `packages/renderer/src/styles` | `base.css` (базовые элементы) + `theme.css` (токены и весь вид) |
| `packages/main/src/ipc/handlers` | `config`, `launch`, `download`, `filesystem`, `updates`, `window`, `pack`, `logs` |
| `packages/main/src/services` | `sessionService`, `trayService`, `updaterService`, `notifyService`, `paths` |
| `packages/main/src/mods/ensureSessionMod.ts` | кладёт jar проверки сессии в `mods/` |
| `packages/shared/src` | `CHANNELS`, типы `LauncherAPI` (единый контракт) |

## Сессия и привязка ника

1. Экран входа шлёт `POST https://ctwserver.webhm.pro/api/launcher_auth.php` с `{login, password}`.
2. Сайт отвечает `{ success, username, token, expires_at }`, где `token` — **RSA-подпись**.
3. Токен живёт **только в памяти main-процесса** (`services/sessionService.ts`) и передаётся игре
   аргументом `-Dctw.session=...`. `localStorage` и `config.json` на ник не влияют.
4. Ник всегда равен нику аккаунта, проверяется по `^[A-Za-z0-9_]{3,16}$`.

**Ключи.** Приватный ключ лежит только на сайте в `api/launcher_auth.php`
(в репозитории — `deploy/api/launcher_auth.php`). Публичный — в моде
`ctw-session-mod/src/main/java/pro/ctw/session/SessionToken.java` (`PUBLIC_KEY_B64`).
Генерация новой пары: см. `ctw-session-mod/keys/` (PEM + SPKI), затем обновить оба места.

**Мод сессии** `ctwsession` (Forge 1.20.1): клиент отправляет токен при входе, сервер проверяет
подпись и ник. Настройки сервера — `config/ctwsession.json`:

```json
{ "enforce": false, "graceSeconds": 12 }
```

`enforce: false` — только пишет в лог (безопасный раскат). `true` — кикает всех без валидной сессии.
Jar едет внутри лаунчера (`resources/ctwsession.jar`) и копируется в `.minecraft/mods` при запуске.

## Админка и сборка модов

Локально:

```bash
cd ../adm-launcher && npm run dev      # API http://localhost:8080
cd ../adm-launcher/admin && npm run dev # панель http://127.0.0.1:5174/admin/
```

Панель занимает 5174, потому что 5173 держит dev-сервер лаунчера — так оба можно
запускать одновременно.

Лаунчер читает `profile` и `manifest` по `packages/main/src/config/launcherProperties.ts`.

> ⚠️ Сейчас там `http://localhost:8080/minecraft/api` — у игроков такого адреса нет.
> Перед публикацией поднимите админку на домен и поменяйте URL (и `publish.url` для обновлений).

## Новое в этой версии

- Экран **«Моды сборки»**: манифест читается в main-процессе, файлы сверяются с диском
  (`установлен / обновить / не скачан`), поиск, фильтры, кнопка **«Докачать N»**,
  свободное место на диске, «Открыть папку модов».
- **«Собрать логи»** (Настройки → Файлы): zip с `logs/latest.log`, старыми логами,
  `crash-reports`, `config.json`, `profile.json`, `mods.txt`, `system.txt`. Токен не попадает.
- **Трей**: крестик сворачивает лаунчер (настраивается), в меню есть «Запустить игру»,
  полный выход — через значок; один экземпляр на систему.
- **Баннер обновления** вместо нативных диалогов: доступно → скачивание с процентом → перезапуск.
- **Экран установки сборки** поверх интерфейса: фаза, проценты, байты, файлы, время.
- **Онбординг** при первом запуске, **раздел «Соединение»** в настройках, проверка сайта на входе.
- Главная: подсказка «не хватает N модов», индикатор «игра запущена», счётчик модов в карточке.
- Настройки: пресеты ОЗУ, дата последней синхронизации, параметры последнего запуска
  (`last-launch.json`), переключатель мода огня (CTW Fire + Veil).
- Клавиатурный фокус, `aria-live` у статусов, Esc — назад на главную, лимит тостов (3).
- Безопасность: интерфейс на `app://ctw`, `webSecurity` включён, CSP задаётся в протоколе.

## Известные ограничения

- Интерфейс раздаётся по своему протоколу `app://ctw` (`window/appProtocol.ts`): `webSecurity`
  включён, CSP задаётся в ответе протокола. Внешние запросы работают за счёт CORS на стороне
  сайта и mcsrvstat; при добавлении нового API не забудь вписать его в `connect-src`.
- Автообновление идёт с GitHub Releases (`sakhaboom/CTWLauncher`): обновление скачивается
  в фоне, ставится в silent-режиме и лаунчер сам перезапускается. Если запущена игра,
  установка ждёт её закрытия. Для запуска из исходников используй `npm start`.
- Конфиг мода `ctwsession.json` создаётся при первом запуске сервера; при отсутствии — `enforce=false`.
