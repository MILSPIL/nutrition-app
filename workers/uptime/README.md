# Сторож тренера SciSense (`scisense-uptime`)

Cloudflare Worker без публічної адреси. Раз на 5 хвилин перевіряє вебтренера https://ntzg.pp.ua ззовні і пише власнику в Telegram, коли тренер перестав відповідати і коли ожив. Спека: `docs/superpowers/specs/2026-12-01-trainer-uptime.md`, розділ S2.

## Що перевіряє

Два запити з заголовком `Origin: https://ntzg.pp.ua`, таймаут 30 с, один повтор через 20 с:

- `GET /meal-api/health`: живий, якщо 200 і `{"ok": true}`;
- `GET /meal-api/trainer/state` без токена: живий, якщо 401 або 429 з JSON-полем `error`.

Тривога йде після двох невдалих запусків поспіль (близько 10 хвилин). Правила і тексти: `src/policy.js`, вони ж описані тестами `test/policy.test.js`.

Чого сторож не бачить: зламаний Hermes або модель при живому API; Telegram-канал тренера.

## Заборона

Токен належить живому боту тренера. Цей код викликає лише `sendMessage`. Ніколи, ні в коді, ні руками, не викликати на цьому токені `getUpdates`, `setWebhook`, `deleteWebhook`: бот тренера перестане отримувати повідомлення. Тест `test/telegram.test.js` перевіряє джерела.

## Файли

- `src/probe.js`: запити і класифікація відповідей.
- `src/policy.js`: стан (один документ), правила, тексти, журнальний рядок.
- `src/telegram.js`: надсилання.
- `src/index.js`: Durable Object `UptimeState` і обробник розкладу.
- `wrangler.toml`: бойове середовище і тимчасове `test` для репетиції.

## Тести

```bash
npm ci --prefix workers/uptime
```

```bash
npm --prefix workers/uptime test
```

`test/runtime.test.js` запускає справжній workerd через Miniflare; мережі тести не торкаються.

## Секрети

`TELEGRAM_BOT_TOKEN` і `TELEGRAM_CHAT_ID`. Джерело: Keychain `scisense-uptime-telegram` (`bot-token`) і номер чату з теки оператора (поза git; у репозиторії його немає). У Worker значення передаються лише через канал (`wrangler secret put <НАЗВА>` читає stdin), у файли й аргументи команд не потрапляють. Без секретів Worker працює, але нічого не надсилає і пише в журнал `"secrets":false`.

Після перевипуску токена бота тренера секрет Worker треба оновити, інакше сторож мовчки оніміє.

## Розгортання

Токен Cloudflare: Keychain `milspil-cloudflare` / `workers-deploy`, передається в `CLOUDFLARE_API_TOKEN` лише на час команди.

1. Репетиція: `wrangler deploy --env test`, секрети в `scisense-uptime-test`. Перший запуск надсилає «ТЕСТ: Сторож тренера SciSense запущено...». Тестова адреса `https://ntzg.pp.ua/__uptime-test` віддає сторінку сайту замість API, тому через два запуски приходить «ТЕСТ: Тренер SciSense не відповідає...». Потім `wrangler deploy --env test --var TARGET_BASE:https://ntzg.pp.ua`: приходить «ТЕСТ: ... знову працює». Разом три повідомлення з позначкою «ТЕСТ». Після цього тимчасовий Worker видаляється (`wrangler delete --env test`).
2. Бойовий: `wrangler deploy`, секрети в `scisense-uptime`. Перший запуск надсилає «Сторож тренера SciSense запущено».
3. Перевірка: у списку розкладів є `*/5 * * * *`; адреса `workers.dev` вимкнена.

Зміни розкладу доходять до мережі Cloudflare до 15 хвилин.

## Відкат

Вимкнути: у `wrangler.toml` поставити `crons = []` і розгорнути, або `wrangler delete`. Бойовий сервер тренера від сторожа не залежить.

## Журнал

Один рядок JSON на запуск: час, підсумок, коди двох запитів, фаза, скільки в черзі і скільки надіслано. Адрес і токена в журналі немає.
