# SciSense: тренер лежав 10.12 05:01-11:59, нічне автооновлення і ліміт старту 15 с

Дата: 2026-12-10, ~11:50 - 12:10 (Київ). IDE: Claude Code (desktop, Code). Модель: Opus 5.5. Сесія 4fab5903. Гілка `claude/silly-euler-3e9966`, worktree `cloud-code-status-check-da47fc`.

## Мета

Юрій надіслав сповіщення сторожа: «Тренер SciSense не відповідає з 05:05 (стан і тренер: HTTP 503, не JSON)», через 6 год повтор. Підняти тренера і знайти причину. Захист від повтору окремим рішенням.

## Що з'ясовано

- Зовні: сайт 200, `/meal-api/health` і `/meal-api/trainer/state` 503 HTML від OpenLiteSpeed. Сервер не перезавантажувався з 01.12, CPU 52-71 % цілу ніч, RAM ~50 %, OOM немає.
- `scisense-api.service`: `Type=notify`, `Restart=no`, `TimeoutStartSec=15s`, `WatchdogSec=2s`, `WatchdogSignal=SIGKILL`. 10.12: Stopping 03:00:49, стоп з кодом 1, Starting 03:00:50, «start operation timed out» 03:01:05, Result=timeout, далі мертвий.
- unattended-upgrades о 03:00 UTC щодня. 10.12 оновлено libc6, nscd, dbus, redis та інші (dpkg 03:00:37-03:00:48 і далі з 03:01:13). Перезапуск служби о 03:00:49, через 1 с після кінця оновлення libc: найімовірніше needrestart. Прямого запису needrestart у dpkg-лозі не дивився.
- 09.12 той самий нічний перезапуск: старт 03:00:38 - 03:00:53, на межі ліміту. Ручний старт 10.12 о 09:59 зайняв 13 с.
- Під час старту дочірні `scisense-y@`, `-w@`, `-payer@` спалили 8,8 / 9,1 / 3,2 с CPU за 10-14 с: старт важкий сам по собі, будь-яке навантаження виводить його за 15 с.
- Перезапуск lshttpd (03:02:12) і redis (03:01:46) був пізніше за падіння, причиною не є.

## Що зроблено

- Тимчасовий sudo-акаунт `scisense-diag2` через xCloud API (погодив Юрій у чаті), закріплений ключ хоста.
- Читання: `inspect-crash.py`, `inspect-apt.py` (журнали, юніт, apt history, unattended-upgrades log, needrestart conf, таймери).
- Одна зміна: `systemctl start scisense-api.service` о 09:59:35 UTC, Started 09:59:48. Після: active/running, NRestarts=0, local health 200 x5 за 1-10 мс; зовні health 200 JSON, trainer/state 403 JSON (без входу так і має бути).
- Доступ відкликано: акаунта в списку немає, SSH `AuthenticationException`, 3 тимчасові секрети видалено з Keychain.

## Незалежне рев'ю

Fable 5.2 недоступний (ліміт до 12.12 11:00), замінено на Opus 5.5 через `claude-ask.py`. Знайшов: lshttpd і dpkg не працювали у вікні старту (виправлено висновок); needrestart не доведено прямо; не пояснено стоп з кодом 1; ризик WatchdogSec=2s SIGKILL лишається; drop-in має сортуватись після `70-personal.conf`.

## Не перевірено

- Хід тренера з телефона після 11:59 (за Юрієм), повідомлення сторожа про відновлення.
- Запис needrestart у `/var/log/unattended-upgrades/unattended-upgrades-dpkg.log`, вміст `70-personal.conf`, залежності юніта.

## Команди і перевірки

- xCloud: `servers.monitoring`, `servers.monitoringHistory` 24h.
- Скрипти і квитанції: `.agents/runtime/deployment/2026-12-10-trainer-down/` цього worktree (поза Git).

## Змінені файли

- Цей журнал, `PROJECT-INFO.md` (рядок стану). Код і конфіг сервера не мінялися.

## Наступні кроки

1. Рішення Юрія: А) drop-in `80-start-timeout.conf` з `TimeoutStartSec=60s` до 05:00 11.12 і в тому ж вікні прочитати dpkg-лог needrestart і `70-personal.conf`; або В) одразу етап 2 (`docs/superpowers/plans/2026-12-02-trainer-uptime-e2.md`, гілка `claude/trainer-uptime`). Рекомендовано А, потім етап 2.
2. Якщо А: етап 2 має прибрати drop-in, інакше він перебиватиме юніт з репозиторію.
3. Розібратись, чому старт 13-15 с і чому стоп завершується кодом 1.

## Ризики

- До фіксу кожне нічне оновлення бібліотеки, яку використовує Node, може знову покласти тренера.
- Варіант «заборонити needrestart перезапускати тренер» не рекомендовано: старі бібліотеки після оновлень безпеки.
