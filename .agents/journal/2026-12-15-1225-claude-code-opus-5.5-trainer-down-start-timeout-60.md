# SciSense: тренер лежав 13.12 05:00 - 15.12 12:16, ліміт старту піднято до 60 с

Дата: 2026-12-15, ~11:55 - 12:25 (Київ). IDE: Claude Code (desktop, Code). Модель: Opus 5.5. Сесія bf0bac8a. Гілка `milspil/bold-wozniak-86834d`, worktree `cloud-code-status-check-da47fc`.

## Мета

Юрій: тренер SciSense не відповідає 54 год (з 13.12 05:05). Підняти і закрити причину, відому з 10.12.

## Що з'ясовано

- Зовні: сайт 200, `/meal-api/health` і `/meal-api/trainer/state` 503 HTML від OpenLiteSpeed.
- `scisense-api.service` failed, `Result=timeout`, з 13.12 03:00:47 UTC.
- apt history: 13.12 03:00:28-30 UTC оновлено `libstdc++6`, `libgcc-s1` та інші бібліотеки GCC 14.
- `unattended-upgrades-dpkg.log`, рядки 1622-1631: needrestart виконав `systemctl restart ... scisense-api.service scisense-payer@ scisense-w@ scisense-y@`, далі «Job for scisense-api.service failed because a timeout was exceeded». Механізм needrestart тепер доведено прямо (10.12 він був лише найімовірнішим).
- Журнал служби: стоп 03:00:32 з кодом 1, старт 03:00:32, timeout 03:00:47 (ліміт 15 с). У вікні старту процес у журнал нічого не писав.
- Drop-in до зміни: лише `70-personal.conf`, рядків Timeout/Restart/Watchdog у ньому немає. OOM немає.

## Що зроблено

- Тимчасовий sudo-акаунт `scisense-diag3` через xCloud API, ключ хоста закріплений (погодив Юрій у чаті, варіант А).
- Читання: `inspect.py`. Зміна: `fix-start.py` створив `/etc/systemd/system/scisense-api.service.d/80-start-timeout.conf` (`TimeoutStartSec=60s`), `daemon-reload` (`TimeoutStartUSec=1min`), `systemctl start` о 10:16:26 UTC, Started 10:16:40 (13,7 с).
- Після: api і три ролі `active/running`, NRestarts=0, local health 200 x5 (1-10 мс); зовні health 200 JSON, trainer/state 403 JSON (без входу так і має бути), повтор о 12:20 200.
- Доступ відкликано: акаунта в списку немає, SSH `AuthenticationException`, 3 тимчасові секрети видалено з Keychain.

## Незалежне рев'ю

Fable 5.2 через `claude-ask.py` (модель у квитанції `claude-fable-5-2`). Головне: 60 с не доводить, що наступна ніч пройде (одночасний restart чотирьох юнітів не відтворено); `Restart=no` і `WatchdogSec=2s` SIGKILL лишаються; коментар у drop-in неточний («аварійний старт понад 15 с», а не «13-15 с»); у `fix-start.py` assert після запису без JSON-звіту. Звірено: дочірні ролі підняв старт API; служба enabled (01.12 після перезавантаження піднялась сама); 10.12 timeout о 03:01:05 є в журналі служби. Коментар drop-in не виправляв, щоб не відкривати доступ заради тексту.

## Не перевірено

- Хід тренера з телефона (за Юрієм) і сповіщення сторожа про відновлення.
- Наступний нічний перезапуск needrestart з новим лімітом.

## Команди і перевірки

- Скрипти й квитанції: `.agents/runtime/deployment/2026-12-15-trainer-down/` цього worktree (поза Git).

## Змінені файли

- Цей журнал, `PROJECT-INFO.md`. На сервері: новий drop-in `80-start-timeout.conf`. Код репозиторію не мінявся.

## Наступні кроки

1. Ранок після найближчого нічного оновлення: перевірити, що тренер живий (сторож сповістить, якщо ні).
2. Етап 2 (`docs/superpowers/plans/2026-12-02-trainer-uptime-e2.md`, гілка `claude/trainer-uptime`): автоперезапуск з паузою 10 с, перегляд сторожа 2 с. Етап 2 має прибрати `80-start-timeout.conf`.
3. Окремо: чому стоп завершується кодом 1; затримки 13 с через проксі OLS.

## Ризики

- Без етапу 2 падіння від сторожа 2 с або іншої причини знову лишить службу мертвою.
- Відкат латки: видалити `80-start-timeout.conf` і `systemctl daemon-reload`.
