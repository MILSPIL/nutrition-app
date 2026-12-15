# 2026-12-15 13:20, Claude Code, Opus 5.5: TRAINER-UPTIME етап 2, код і CI

- Сесія: bf0bac8a (продовження після простою тренера 13-15.12).
- Ціль: етап 2 TRAINER-UPTIME (план затвердив Юрій 15.12, нічне вікно Б, без проміжної латки): служба сама піднімається після аварії, сторож пише «перезапускався».

## Зроблено
- PR 59 (етап 1) злитий у codex/hermes-personal-server (07fb7ee). PR 61 (журнал простою) злитий у main (24cd436).
- Гілка claude/trainer-uptime-e2, PR https://github.com/MILSPIL/nutrition-app/pull/62 (чернетка, база codex/hermes-personal-server):
  - юніт deploy/personal/scisense-api.service: Restart=always, RestartSec=10s, StartLimitIntervalSec=0, WatchdogSec=20s, TimeoutStartSec=60s;
  - server/main-core.mjs: коди 0/1/70/71; помічник серцебиття ігнорує SIGTERM (це давало код 1 на кожній зупинці);
  - /meal-api/health віддає startedAt; сторож: «перезапускався», тихо 02:55-03:30 UTC, не частіше 1 на годину;
  - CI-сценарії restart-kill, restart-repeat, watchdog-20, restart-timeout, exit-70; тест K16; документи і спека.
- Докази: червоні прогони 49522438713, 49524927889, 49525443493 (K15); зелений 49525906136 (усі 5 сценаріїв: пауза 10 с, новий PID). Сторож 56/56, main-core 9/9, gateway 30/30.
- Знахідка CI PR 62: старий systemd-smoke чекав код 1 на відмову старту, тепер 71 (5dd4804).

## Не зроблено
- Рев'ю Fable 5.2 і spec-reviewer ще йдуть; Codex вимкнено в проєкті (.agents/codex-review.json).
- Крок 7 (публікація на сервер) чекає окремого «так» Юрія. На сервері поки латка 80-start-timeout.conf (60 с).

## Ризики
- Локально 4 файли тестів падають через кириличний шлях на macOS (не наші, у CI зелені).
- Ранкова перевірка після нічного оновлення 16.12: чи латка 60 с витримала.

## Доповнення 15:45: рев'ю і злиття
- Fable 5.2 (claude-fable-5-2, квитанція .agents/runtime/claude-review/2026-12-15-131238-review-e2-fable.md): підтверджено і виправлено: документ сторожа з етапу 1 без полів Е2 (повідомлення «перезапускався» ніколи не прийшло б, лічильник NaN); зупинка під час старту чекала кінця старту проти TimeoutStopSec=5s; зупинка без межі часу; uncaughtException давав 1 замість 70; гонка 70/71. Додано число прихованих перезапусків у тексті, коментар юніта про 71, знімок apt-daily-upgrade.timer у кроці 7. Відхилено: розбір виводу CI (зелений прогін доводить). Лишено за планом Б: suspect -> ok уночі дає повідомлення.
- spec-reviewer (Opus): код K11-K17 прийнято, 4 зауваження до спеки виправлено (7ef5933), __pycache__ у .gitignore.
- CI після виправлень: 49528156027 зелений, PR 62 4/4. PR 62 злитий squash у codex/hermes-personal-server (d8d89f3). Codeindexer: card_a302df0aed0d.
- Далі: крок 7 (публікація) чекає «так» Юрія.
