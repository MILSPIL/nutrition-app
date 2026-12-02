# SciSense / nutrition-app

## Project

- Назва: SciSense
- Репозиторій: `nutrition-app`
- Стан Git визначай свіжими `git status` і `git worktree list`; у сусідніх деревах лишаються окремі незавершені матеріали.

## Сторож тренера (TRAINER-UPTIME, етап 1), 2026-12-02

2026-12-02 09:50 UTC: у Cloudflare працює Worker `scisense-uptime` (акаунт milspil, розклад `*/5 * * * *`, без публічної адреси). Раз на 5 хвилин перевіряє `/meal-api/health` і `/meal-api/trainer/state`, після двох невдач поспіль пише Юрію в бота тренера, потім нагадує раз на 6 годин і повідомляє про відновлення. Доказ: журнал Worker (репетиція, три повідомлення «ТЕСТ» доставлено; перший бойовий запуск `ok`, `sent: 1`), розклад і `workers.dev: enabled false` з API Cloudflare. Код: `workers/uptime/`, PR https://github.com/MILSPIL/nutrition-app/pull/59. Причина: тренер лежав 23.11 - 01.12 (служба `scisense-api` упала, `Restart=no`), ніхто не знав. Бойовий сервер на цьому етапі не змінювався: служба сама досі не піднімається (етап 2), текст у застосунку не змінено (етап 3). Спека: `docs/superpowers/specs/2026-12-01-trainer-uptime.md`.

## Правила голосу тренера, реліз 8d0536e, 2026-11-02

2026-11-02: на сервері реліз `8d0536e` (PR #57), змінено лише `TRAINER_POLICY` у `server/trainer/tools.mjs`, фронтенд, адаптери й номер версії без змін. Доказ: квитанції `install` і `verify`, `/meal-api/health` 200, історія, записи їжі й облік без змін. Власник залишив голос як є, картка `card_067ff3dceee5` чекає його перевірки обліку їжі. Межа довжини правил у тестах 2250 байт при 2222, запас capacity probe у CI 55 байт. PR #51 конфліктує, база тепер `8d0536e` (`card_b000288a17bc`).

## SciSense 1.9.9 (простий запис через тренера), 2026-10-30

2026-10-30: етап 1 з 2 реалізовано в гілці `claude/simple-logging-199`, чернетка PR https://github.com/MILSPIL/nutrition-app/pull/53 у `codex/hermes-personal-server`; НЕ опубліковано, публікація лише після окремого «так» Юрія. Цифри ккал/БЖВ із повідомлення рахуються одразу як «Введено вручну», тренер не питає зайвого, фото скріпкою будь-коли, порада разом із чернеткою, «Зараз за день» у квитанції; 2026-10-31 поле повідомлення без прокруток і стрибків (S8, на прохання Юрія; кнопка «нотатка без оцінки» лише після збою, П7 чекає його згоди). Доказ: CI PR #53 4/4 на `4da9a0d` (Node 24.22.1, браузерні K9b і K13, межа 34000); локально `test:server` без нових падінь (7 базових), `test:ci` 385/385, збірка, K11 diff порожній; ревʼю Codex (5 знахідок, усі виправлені) і spec-reviewer `ВЕРДИКТ: done` на `4da9a0d`. Етап 2 (1.10.0: автозапис, правка збереженого) окремою спекою. [Спека](docs/superpowers/specs/2026-10-30-simple-logging-199.md).

## Поточний стан вебтренера, 2026-10-28

2026-10-28 08:34 UTC: SciSense 1.9.7 опубліковано на https://ntzg.pp.ua/, лише сайт, release `36a994f52c9c7d842a70885e66de2a66e7bd5c56` (PR50, squash; дерево ідентичне перевіреному 259fdee). У картці їжі кнопка «Прибрати» біля кожного продукту, крім останнього; продукт без калорій більше не блокує «Додати» і зберігається нотаткою; над «Додати» пояснення, що станеться. CI на release SHA 40656499201: 4/4 SUCCESS. Сервер не змінювався: бекенд і активація на `576d7d1`, API не перезапускався (PID незмінний); 37 HTTPS SHA, сайт/API 200; тимчасовий адміністратор відкликаний, SSH відхилено, 3 тимчасові секрети видалені. Перевірку з телефона (K10) приймає Юрій. [Доказ](docs/evidence/card-control-197-2026-10-28.json), [спека](docs/superpowers/specs/2026-10-27-card-control-197.md).

2026-10-27 20:13 UTC: SciSense 1.9.6 опубліковано на https://ntzg.pp.ua/, release `576d7d1e62b32173f31cf541b89ef048a6f8e75a` (PR49, squash; дерево ідентичне перевіреному beb209b). Тренер отримує 25 виправних кодів як підказку, а не «технічний збій»; нова їжа на дату з незбереженою карткою дописується в неї; друга картка на ту саму дату більше не зникає; «Не вдалося зв'язатися» лише після 10 с і зникає сама; статус під повідомленням; **жирний**. CI на release SHA 40574698140: 4/4 SUCCESS. На сервері замінено 4 файли (drafts, personal-backend, tool-errors, tools), Python-адаптери й policyHash без змін; незавершених обробок перед перемиканням 0; історія, збережена їжа й облік незмінні; 37 HTTPS SHA, сайт/API 200; зашифрований бекап перевірений поза сервером; тимчасовий адміністратор відкликаний, SSH відхилено, 3 тимчасові секрети видалені. Перевірку з телефона (K13) і пілот приймає Юрій. [Доказ](docs/evidence/chat-fix-196-2026-10-27.json), [аудит живого коду](reports/2026-10-27-live-code-audit.md).

2026-10-27: виправлення контексту й стрічки чату реально опубліковане як1.9.5/16a7348. Збережені записи стали короткими квитанціями, нова переписка йде після них; повтори повних snapshot усунені без переписування Native-історії. Дві реальні поради завершені за5с і4с, по1POST, без збереження їжі; pending0.344React/79Node/137browser/28Native checks, незалежне рев’ю та CI40482809890 усі4SUCCESS.37HTTPS SHA й сайт/API200 перевірені, backup перевірений offsite, тимчасовий адміністратор відсутній і3секрети видалені. Телефон/пілот лишаються pending. [Доказ](docs/evidence/trainer-chat-reliability-2026-10-27.json). Нижче історія.

2026-10-27: frontend/backend1.9.4,1c81bce реально опубліковані;37HTTPS SHA й сайт/API200 перевірені. Native FIFO відновлений адресним скасуванням хвоста, потім голови, без повторів старих входів. Новий реальний запит завершений: ready-прев’ю,1повний продукт,1автоматична літера,3POST,0збережень; усі старі unknown зняті.79Node/51React/43голосові/87браузерних перевірок і незалежне рев’ю PASS; CI40419061094 усі4SUCCESS. Тимчасовий адміністратор відсутній,3тимчасові секрети видалені, власні браузери й caffeinate прибрані. Контрольна обробка88491мс, тому швидкість/пілот та телефонне приймання обох профілів залишаються pending. [Доказ](docs/evidence/trainer-normal-use-2026-10-27.json). Нижче історія.

2026-10-27: frontend1.9.3 і backendd2464ad опубліковані, 37 HTTPS-файлів SHA та сайт/API200 перевірені. Загальну квоту8turn/24POST прибрано, accounting збережено;12POST/90с на одну обробку,2CPU/2GiB/swap0. CI40414398134 усі4SUCCESS;51React,43голосові та87браузерних перевірок, скріншоти оглянуті. Обидва Native-профілі окремі, max_turns8 фактично перевірено. Реальна проба виявила Native FIFO, призупинений старою unknown-спробою: новий вхід лишився queued,0POST, без збереження їжі. Працездатність реального тренера поки НЕ прийнята; наступний крок: узгоджене скасування App/Native без відтворення старих входів. Свіжа копія offsite+authenticateddecrypt перевірена, тимчасовий адміністратор відкликаний і відсутній. Нижчі записи є історією.

2026-10-26 21:47 UTC: frontend1.9.2/5dc809a та backendfec3ac2 реально працюють на сайті. Голос після зупинки переходить у редаговане прев’ю з явним надсиланням і скасуванням. Виправлені headerless Codex SSE, дата з крапкою, передавання типізованої tool-помилки та повторний запуск публічного IPC каналу після невдачі. Контрольний реальний запит завершений: ready-чернетка,2повних продукти,2автоматичні літери,0збережень. Сайт/API200,37publicSHA;327React/79coachbrowser/33voicechecks,46Node/4PythonIPC,16native/12IPCchecks і незалежне рев’ю PASS. Ліміти8turn/24POST незмінні, використано6/16; залишилось2turn, це поточний пілотний гейт. Snapshot перевірений offsite+authenticateddecrypt, тимчасовий адміністратор відкликаний/відсутній. [Доказ](docs/evidence/coach-food-preview-2026-10-26.json). CI40406716349 пройшов усі4групи. Приймання телефона та G02/G05/G07/G08/G11 залишаються pending; нижчі записи є історією.



2026-10-26T20:21:27.502032+00:00: frontend1.9.1/b26fbd5 реально на сайті: очищення поля дня, підтвердження «Готово»/Enter і правильна дата без metadata-write. 323React/79browser checks,375/390/1366px,edges0; CI40393157075 усі4SUCCESS; усі37publicфайлів SHA перечитані, сайт/API200. Backend9c218d1 і PID незмінні. Два погоджені приватні зведення внесені по черзі без старих імпортів, точний readback; подробиці поза Git. Тимчасові Google token/admin прибрані, present=false. [Доказ](docs/evidence/day-selector-2026-10-26.json). Телефон/owneracceptance та попередній Hermes B3 лишаються pending.

2026-10-26T17:10:05.982298+00:00: B2 реально активований, реліз9c218d1:4сеанси/88повідомлень/2матеріали з незмінними ID/контекстом,2ізольовані профілі. Сайт/API200, встановлений Hermes Desktop бачить gpt-6.1-sol і ту саму основну історію;4HTTP routes/negative401 та SSH TCP/session denial перевірені. Temporary admin06 відсутній. B3 контрольна відповідь ще не подана, UI інструмент завершився timeout; Google data-session, реальна відповідь/STT, приймання дружини та щоденний offsite pending. Snapshot/restore пройдено до native policy adoption. [Доказ](docs/evidence/hermes-personal-live-2026-10-26.json). G02–G11/C01–C10 pending. Нижчі записи є історією.

2026-10-26T12:51:02.475056+00:00: A0 нового native OpenAI входу на сервері завершений: encrypted revision1, тимчасовий HOME прибраний,0модельнихвикликів. Окремий Firebase акаунт дружини підготовлений без пароля/хибного email-proof. Source inventory однозначна; уточнений Mac exporter пройшов40Native перевірок і fresh review, [доказ](docs/evidence/hermes-personal-source-compat-2026-10-26.json). B2 import/Desktop/B3 ще не виконані; старий production21b0cd3 збережений, тимчасовий admin03 відкликаний і відсутній.

2026-10-26T12:06:32.081502+00:00: пакет9c218d1 і всі4CI перевірки пройдені. На фактичному MS-WEB B1-r2 пройшов39 перевірок сховища/контексту та33 перевірки двох native профілів, фото, моделі й перезапуску; пік1435893760байтів у2GiB,2CPU,swap0,Tasks128. Фізичне завершення підтверджене, чинний production21b0cd3 без змін. A0 окремого входу й B2 приватної історії наступні,0реальнихAPI/STT. [Доказ](docs/evidence/hermes-personal-host-b1-2026-10-26.json).

2026-10-26T10:46:00.363084+00:00: actual-host B1 виявив холодний startup після зміни моделі. Виправлення готує обидва native чати до ACK й фізично завершує профілі/payer при скасуванні до звільнення черги. Незалежне рев’ю PASS, 48/48 тестів і два OS-відтворення PASS. Новий CI/пакет/серверний повтор ще очікуються; production21b0cd3 не перемкнений, справжніх API/STT 0. Доказ: [.agents/journal/2026-10-26-1215-codex-gpt-6.1-sol-hermes-host-b1.md](.agents/journal/2026-10-26-1215-codex-gpt-6.1-sol-hermes-host-b1.md).

2026-10-26T12:15:17.115764+02:00: адресна зашифрована резервна копія 334 записів перевірена відновленням; public db33308 встановлений поруч із чинним. На сервері пройшли 39 native перевірок історії/контексту. B1 служби чату ще виправляється; A0/B2/B3 і приватне перенесення не виконані, production21b0cd3/PID незмінні. Реальних API/STT 0. Доказ: [2026-10-26-1215-codex-gpt-6.1-sol-hermes-host-b1.md](.agents/journal/2026-10-26-1215-codex-gpt-6.1-sol-hermes-host-b1.md).

2026-10-26T07:52:58.862505+00:00: Keychain доступ відновлено; тимчасовий scisense-voice створений, pinnedSSH rootread inventory пройшла. Чинний21b0cd3/APIactive, вільно5.68GBRAM/173GBdisk, bwrapSHA й scopedAppArmor відповідають очікуванню; personalroles/paths відсутні. Native/Python вже встановлені, тому доstage потрібна адресна звірка, безoverwritecurrentruntime. ModelAPI/$5/privateprofile не чіпали; B1щеpending. Доказ: приватна host-inventory квитанція та новий journal.

2026-10-26T06:33:54.954592+00:00: кандидат db33308 повністю пройшов CI40278840084; реальний V3 package287app/31727runtime,4archiveSHA+allappSHA, disabledV3/noUID, independent review PASS. Linux39backup/context tests і33canonicalruntimechecks, peak1394073600bytes/OOM0. Keychain unlock та actual-host inventory ще очікуються; B1/A0/B2/B3 не пройдені, production21b0cd3 без змін. [Доказ](docs/evidence/hermes-personal-package-db33308-2026-10-26.json).

2026-10-26T06:15:43.252617+00:00: canonical snapshot/restore пройшов39native/CLI/context tests+4OSguards та свіже рев’ю PASS; source SHA і tail/unknown підтверджені. CI2fc0cbf PASS. Host access/backup destinations відсутні, Keychain check timeout; B1/A0/B2/B3 ще не виконані, production без змін. [Доказ](docs/evidence/hermes-personal-snapshot-2026-10-26.json).

2026-10-26 04:30 UTC: actual Electron + Native пройшов text/photo/dialog/terminal event/exact replay після закриття клієнта:36 checks,9 OS-guarded processes,7 fake POST,0 real API;0 page errors, browser cleanup verified. [Доказ](docs/evidence/hermes-personal-desktop-wire-2026-10-26.json). Linux candidate CI, міграція, пакети й B1–B3 ще pending; production не змінений.

2026-10-26 04:18 UTC: приватний per-UID Desktop transport і V3 binding підготовлені;29 targeted Node tests та свіже незалежне рев’ю PASS після1P1/2P2. [Контракт](docs/deployment/hermes-personal-desktop-01.md). Actual Electron уже надсилає повідомлення до справжнього synthetic Native й отримує відповідь/terminal event, без unhandled errors; UI photo chooser та replay після закриття Desktop ще pending. Host, ключі, бюджет і production не змінені.

2026-10-26 03:31 UTC: внутрішній Desktop adapter пройшов 51 Node і 35 actual Native перевірок, 9 OS-guarded процесів. Повтор після втрати з’єднання не виконується вдруге; події, фото й історія спільні. Незалежне рев’ю PASS. [Доказ](docs/evidence/hermes-personal-desktop-adapter-2026-10-26.json). CI `dd417ad` повністю PASS, але зовнішній Desktop transport, міграція й B1–B3 ще pending; production не змінений.

2026-10-26 03:02 UTC: native вибір моделі власником пройшов 36 Node, 7 payer та 29 actual runtime перевірок, 9 OS-guarded процесів; історія після select/restart незмінна. Незалежне рев’ю PASS після 4 P2. [Доказ](docs/evidence/hermes-personal-model-selection-2026-10-26.json). Desktop facade, міграція й B1–B3 ще pending, production не змінений.

2026-10-26 02:42 UTC: actual Native Hermes у Linux пройшов 23 перевірки двох профілів, restart, refresh і трьох різних фото; пік 1,39 GiB за межі 2 GiB, 2 CPU, swap 0, OOM 0. [Доказ](docs/evidence/hermes-personal-native-linux-2026-10-26.json). Оновлений messenger browser test пройшов 31 перевірку, зовнішні відступи 16/16 і дельти 0. Desktop facade, міграція й B1–B3 ще pending; production не змінений.

2026-10-26 02:07 UTC: OS/systemd CI19e4028 PASS у2CPU/2GiB/swap0:3UID,TSYNC,TTL,kernel timer,7drain cases,OOM0,cleanuptrue. [Доказ](docs/evidence/hermes-personal-linux-2026-10-26.json). Actual Native/resource/Desktop/міграція/B1–B3 ще pending,production не змінений.

2026-10-26 02:04 UTC: V3 activation/main/free STT та tmpfs uploads пройшли16Node/13actualPython, незалежне рев’юPASS після2P2. [Контракт](docs/deployment/hermes-personal-v3-01.md). LinuxCI/canonicalDesktop/міграція/live ще pending;production не змінений.

2026-10-26 01:40 UTC: Linux systemd launcher/guardian/TSYNC/kernel deadline підготовлені локально;29Node/5Python і25actual Mac runtime checks PASS,5P2 рев’ю виправлені. Linux CI ще pending, production не змінений. [Журнал](.agents/journal/2026-10-26-0340-codex-gpt-6.1-sol-hermes-linux-services.md).

2026-10-26 01:23 UTC: окремий zero-cost Groq limiter пройшов3Node tests і незалежне рев’ю PASS, без старого$5. [Доказ](docs/evidence/hermes-personal-free-stt-2026-10-26.json). [Linux контракт](docs/deployment/hermes-personal-linux-01.md) зафіксував startup/drain/watchdog/TSYNC гейти. Компонент/launcher ще не активовані, production не змінений.

2026-10-26 01:01 UTC: приватна історія фото/viewer/delete/missing пройшла25actual-runtime checks/6OS processes,10Python/34React/58browser і незалежні рев’ю PASS. Окремо доведено expired native refresh, exact bearer післяrestart і ready draft без4POST. [Доказ](docs/evidence/hermes-personal-photos-2026-10-26.json). Mobile gutters16/16,overflow0,tap44;0realAPI. Server activation/Linux/Desktop/migration/live ще pending, production не змінений.

2026-10-26 00:50 UTC: personal runtime/Firebase client пройшли16actual-native checks/6OS-guarded processes,17Node/7React і незалежне рев’ю PASS після2P2. [Доказ](docs/evidence/hermes-personal-runtime-2026-10-26.json). Два UID, explicit dataProfileId, history/session restart, fail-closed missing schema/provision cleanup. Production/Linux activation/Desktop/private migration ще pending;0реальнихAPI, production не змінений.

2026-10-26 00:44 UTC: ready-чернетка може локально завершити Native turn після3physicalPOST, без четвертого запиту чи автоматичного Add.72Node перевірки та незалежне рев’ю PASS після P2-виправлення native malformed-tool result. [Журнал](.agents/journal/2026-10-26-0244-codex-gpt-6.1-sol-hermes-personal-draft-completion.md). Runtime/live ще pending, production не змінений.

2026-10-26 00:32 UTC: canonical контекст і confirmed append пройшли27actual native checks,10contextPython/29nativePython/53Node/23React та незалежне рев’ю PASS. Сховище прив’язане доHOME, втрачені факти не замінюються порожніми, lostACK звіряється зnative receipt. [Доказ](docs/evidence/hermes-personal-context-2026-10-26.json). Production runtime/import operator/Desktop/Linux/live ще pending;0реальнихAPI, production не змінений.

2026-10-26 00:01 UTC: native фото/replay пройшли21actual перевірку з великимиPNG і фізичним restart;4tools/8syntheticPOST,7OS-guarded processes. Окремо29nativePython+7mediaPython+53Node+26React PASS, незалежне рев’ю закрило1P1/4P2. [Доказ](docs/evidence/hermes-personal-media-2026-10-26.json). Linux tmpfs/drain/ресурсний canary, history фото UI, runtime/міграція/live ще не завершені.0реальнихAPI, production не змінений.

2026-10-25 23:46 UTC: захищена perUID Firebase-сесія читання пройшла16offline тестів; додатково8Gateway тестів перевірили реальний dayProof у model callback. Незалежне рев’ю PASS після двох failure-виправлень. [Доказ](docs/evidence/hermes-personal-data-session-2026-10-26.json). Компонент ще не підключений до runtime;0реальнихHTTP, production не змінений.

2026-10-25 23:37 UTC: AppGateway підключено локально до canonical Hermes через perUID backend. Свіжий snapshot після черги, native receipt до tool, фізичний drain до наступного UID.58Node+22React та13actual-native joint checks PASS, незалежне рев’ю PASS,3tools/6syntheticPOST,0realAPI. [Доказ](docs/evidence/hermes-personal-web-gateway-2026-10-26.json). Runtime/Firestore delegation/фото/Desktop facade/міграція/live ще не завершені; production не змінений.

2026-10-25 23:09 UTC: actual-native зв’язка owner/Codex producer/шифрований parent/coordinator пройшла9інтегрованих перевірок.2native tools і4synthetic POST; спільна історія web/Desktop, ізольований другий профіль, фізичний restart зі сталими messages і birth-epochreceipt.5nativeпроцесів пройшли OS4canaries. Окремо17Core+4Payer+11transportNode та12NativeIPC checks; незалежні binding/lifecycle рев’ю PASS. [Доказ](docs/evidence/hermes-personal-joint-2026-10-26.json). HTTP gateway/Desktop facade, приватна міграція, реальний вхід іlive ще не підключені.0реальнихAPI, прод не змінений.

2026-10-25 22:42 UTC: native Codex payer HERMES-PERSONAL-01 пройшов31offlinePythonтест і10actual-nativeIPC перевірок, плюс11Node transport і2Node payer regression. Native SDK отримав текст/потік через synthetic Responses; wiremodel перевіряється після zstd/gzip. Окремий watchdog фізично зупиняє child навіть між modelcalls; наступний turn бере нову identity доPOST. Незалежне рев’ю PASS. [Доказ](docs/evidence/hermes-personal-payer-2026-10-26.json). Активований технічний lane лише OpenAI Codex; інші auth/transport відхиляються до resolver. PayerIPC/coordinator/DesktopUI/private migration/livecutover ще попереду,0realAPI, productionне змінений.

2026-10-25 22:38 UTC: durable queued intent HERMES-PERSONAL-01 прив’язується до поточного native Bot Chat лише після взяття спільної черги. Облік фізичних POST переживає рестарт і діє для двох профілів: максимум3наturn,8turn/24POST для B3 без зміни scope/cap викликом. 13тестів та незалежне рев’ю пройдено. [Доказ](docs/evidence/hermes-personal-budget-2026-10-26.json). Інтегрований payer/coordinator/live ще не завершені, production не змінений.

2026-10-25 22:14 UTC: native auth hooks і HTTPX egress primitives пройшли33offline тести та9actual-native IPC перевірок; незалежні рев’ю закриті. Durable pending до refresh, exact rotated-token checkpoint до model use; observer бачить кожний SDK retry/redirect, справжній wire model і terminal model, gzip, скасування та окремі deadline. [Доказ](docs/evidence/hermes-personal-connection-2026-10-26.json). Це окремі компоненти: спільний producer/Node counter/фактичний45s sync watchdog і live login ще не підключені. Через xCloud лише прочитано MS-WEB: connected,4CPU,7935MiB RAM/5162available; без змін сервера, Keychain values, моделей чи $5.

2026-10-25 21:36 UTC: шифроване сховище майбутнього спільного підключення пройшло6синтетичнихтестів та незалежне рев’ю. Невизначене оновлення токена після рестарту вимагає нового входу; усі зміни звіряють revision, щоб запізніла операція не повернула стару авторизацію. [Доказ](docs/evidence/hermes-personal-credentials-2026-10-25.json). Nativeauth hooks, tmpfs launcher та фізичний облік POST ще не підключені; реальних секретів/мережі/production змін немає.

2026-10-25 21:32 UTC: постійний native owner та внутрішній Node IPC HERMES-PERSONAL-01 пройшли12Pythonтестів і9actual-native перевірок двох каналів/рестарту. Native tool виконався через IPC, sameID/точні повідомлення/відомий receipt збережені без повторного inference. Окремо11Node failure-тестів,3Python Peer і4source guard; незалежне рев’ю закрило2P1 та P2 ownership/auth/source/IPC. Fence для заміни лише після await process.close() разом із parent callbacks. [Доказ](docs/evidence/hermes-personal-owner-2026-10-25.json). Payer/coordinator/DesktopUI/приватна міграція/live ще попереду; production21b0cd3 не змінений.

2026-10-25 20:50 UTC: HERMES-PERSONAL-01 має локальні17профільних/outbox/queue тестів і6тестів native provider plugin. Юрій оновив робочий sourceDesktop до0.22.5/bf0203; ізольована Light-копія з вузьким canonical-remote patch пройшла25socket/codec перевірок і збірку. Native3f2 sanitized GUI import + Bot Chat title adoption відновив той самий ID/повідомлення без executable Mac policy. Докази: docs/evidence/hermes-personal-{outbox,provider,desktop-codec,native-contracts}-2026-10-25.json. Потрібні інтегровані owner/payer/Desktop, приватна міграція та livecutover; прод не змінений.

2026-10-25 20:21 UTC: пряме уточнення Юрія, приватний SciSense підключається до його Hermes; модель/провайдер/оплату він обирає там. Зовнішнє звернення OpenAI скасовано, нічого не надіслано; окремий SciSense OAuth-застосунок не створюється, A0 тепер технічна перевірка native підключення. Локальні норми/UI мають301Jest,229server,36built-browserchecks для2акаунтів/375,390,1366/keyboard480; незалежне рев’ю пройдено після виправлення unset-прогресу. Native3f2 whole-store snapshot/restore на порожній volume за тим самим canonical path зберіг сесію/хвіст/ledger, підняв epoch, interrupted input ставunknown без повтору. Старий genericimport цього не забезпечує. Спільний remote/Desktop ingress і livecutover ще не завершені; production21b0cd3 не змінений.

2026-10-25: поведінковий крок0 HERMES-PERSONAL-01 відтворив native блокер: named Responses і resume до export працюють, після export/import тієї самої canonical сесії `not_found`; змінений existingID skipped, readonly input lookup відсутній.0мережевих/модельних запитів; працюючий профіль не відкривався, temporary HOME очищено. InstalledDesktop73162 не підтримує потрібний canonical adapter. [Доказ](docs/evidence/hermes-personal-native-contracts-2026-10-25.json), [точний додаток сумісності](docs/deployment/hermes-personal-compat-01.md). Приватна міграція/активація призупинені технічно, дозволу не бракує; незалежні локальні target/UI продовжуються.

2026-10-25: Юрій прямо погодив усі кроки HERMES-PERSONAL-01 до фінального результату. Старт `codex/hermes-personal-server` від1bc154f, G01 passed, C01–C10 pending. Технічні A0/сумісність/backup не підміняються дозволом; автоматичних платних fallback/збільшення ресурсів немає. Крок0 перевіряє реальний pin3f2 та installedDesktop73162 на ізольованих синтетичних даних. Попередній production21b0cd3 не змінено. Доказ дозволу: останнє повідомлення власника та розділ рішення у [плані](docs/superpowers/plans/2026-10-25-hermes-personal-server.md).

2026-10-25: журнал серверної проби2133 перенесено в main через [PR33](https://github.com/MILSPIL/nutrition-app/pull/33), merge43a0d2f; обидві CI пройдено, source/main/origin blob bb092ac589ad42e7baa3d6ede5496fd326acc20d однаковий, у main додано лише журнал. За новим дорученням готується HERMES-PERSONAL-01: канонічна історія сайта/Desktop, окремі профілі подружжя, бажаний спільний платник через підписку Юрія без ChatGPT-акаунта дружини. [Специфікація](docs/superpowers/specs/2026-10-25-hermes-personal-server.md) пройшла два кола fresh spec-probe; [план](docs/superpowers/plans/2026-10-25-hermes-personal-server.md) готовий на погодження: Claude Fable 5.1 дав 18 пунктів, 14 підтверджені/4 часткові враховано; фінальна свіжа звірка Codex D1–D5 passed. [Доказ](docs/evidence/hermes-personal-plan-review-2026-10-25.json). Наявні 40 компонентних тестів пройдено на Node24.22.1, новий E2E не виконаний. A0 постійного сімейного використання підписки ще не підтверджений; авторизація старого Codex-клієнта не є доказом підтриманості нового вебсценарію. Реалізація/приватна міграція/активація не початі, чинний реліз незмінний.

2026-10-25 18:33 UTC: CODEX-SERVER-PROBE-01 пройдена. Native клієнт Hermes на Linux отримав дві підтверджені відповіді GPT-6.1 Sol через ChatGPT/Codex, 3,941 с та 2,440 с; друга після штатного OAuth refresh HTTP 200. Два фізичні модельні POST, без Anthropic/API-fallback; 2CPU/2GiB/swap0. Профіль, тимчасова служба, сховище й адміністративний доступ прибрані; SSH відхилено, три тимчасові Keychain-записи видалено, чинний release21b0cd3 і health200 збережені. [Доказ](docs/evidence/codex-server-probe-2026-10-25.json), [письмовий порядок](docs/deployment/codex-server-probe-01.md). Це доводить підпискове серверне з’єднання клієнта Hermes. Справжній персональний тренер, його пам’ять/історія/Desktop і розділення акаунтів ще НЕ перенесені; нинішній сайт продовжує використовувати окремий Anthropic-вебпрофіль. Наступний крок: специфікація канонічного серверного тренера та двох ізольованих профілів із продуктовим напрямом tracker-first.

2026-10-25 16:38 UTC: на https://ntzg.pp.ua працює SciSense1.9.0/HERMES-COACH-02/I01, release `21b0cd3116fce40d1dd706244cbff4bde81ef156`. Exact CI40211603506:4/4PASS; пакет226/36файлів, незалежні рев’ю, публічні36/36хешів і health200 підтверджені. Живі Google-вхід, явний запис/Groq, побутова порція, дата «вчора», Add/replay/reload і порада за підтвердженим днем пройдені. Фінальні приклади: яблуко20.9с→З/50%, картопля33.7с→А/111.1%, фото кефіру22.9с→Б/74.1%,200г→80ккал; прев’ю готове, одна «Додати».375/390/1366px:overflow0, дельти країв0, gutters16/16. Погоджений бюджет не перевищено, незавершених викликів немає;2CPU/2GiB/swap0/45с/3provider calls збережені. Тимчасовий admin відсутній, SSH відхилено;6тимчасових секретів прибрані, власний синтетичний чат і тестовий запис очищені. Справжні20–24.10 і Telegram не змінені. C08/телефон/Mac-off/пілот ще приймає Юрій; окрема історія залу/басейну/абонементів наступним етапом. P3 пояснення маси зафіксовано у card_d5913121e1be, числа й збереження правильні. Доказ: docs/evidence/hermes-coach-live-deployment-2026-10-25.json. Продуктовий main не злитий. Санітизований журнал1210 уже в main через [PR32](https://github.com/MILSPIL/nutrition-app/pull/32), commit `dca29f3d3fc044d8e30dd9ed672f1be58e6ed610`; обидві CI пройдені, source/main/origin blob `e6adb336ac5b46e4c1cdee5a283e97f6c6cfefe3` однаковий. Нижче історія попередніх етапів.

2026-10-25: HERMES-HOST-01 виконано, фактичні MS-WEB canaries PASS. Синтетичний Hermes turn15.182с,2CPU/2GiB/swap0, пік372285440байтів, OOM0; parent/nested/negative checks і cleanup пройдені, credential-масиви проби порожні. Чинний сайт9f2759b не перемкнуто, продовжується приватна активація. Доказ: docs/evidence/hermes-host-canaries-2026-10-25.json. Журнал1134 у main через PR31/4454562, source/main/origin blob b3ccf3c6a6b3ca6430937997014f9496e0d6efff, CI2/2PASS.

2026-10-25: Юрій явно погодив HERMES-HOST-01, точковий профіль AppArmor і продовження розгортання. Новий гейт знято, план виконується зі збереженням global restriction1, ресурсів і чинного сумарного$5.

2026-10-25: після розблокування Mac доступ до Keychain/SSH відновлено; проведено адресну інвентаризацію MS-WEB. Чинний release9f2759b активний, modelcalls0, залишок чинного$5 дорівнює$4.468212. Виявлено host gate: user namespace від scisense відмовляє на uid_map за AppArmorrestriction1, bwrapprofile відсутній. Підготовлено [точкове доповнення HERMES-HOST-01](docs/deployment/hermes-host-apparmor-01.md); parse-only профілю пройшов, kernelpolicy не змінено. Новий релізcd7b02d не встановлено; рішення щодо окремого AppArmor-дозволу очікується. Тимчасового адміністратора вже відкликано, API-список і відхилений SSH-вхід це підтвердили. [Доказ](docs/evidence/hermes-host-preflight-2026-10-25.json).

2026-10-25: локальний етап HERMES-COACH-02/I01 завершено в `codex/hermes-coach-overnight`. Кандидат `cd7b02d345385909ab8c59b42a0d48f78833f7f6` пройшов усі чотири групи CI40137268017 (спроба2), 283 клієнтські тести, 213 серверних, 65 перевірок правил/доступу та 47 сценаріїв сховища. Незалежні рев’ю без відкритих P1/P2. Готові перевірені основний UI (36 файлів) і вимкнений пакет (224 файли застосунку, 31726 runtime); п’ять HTTP-перевірок упакованого API пройшли без зовнішніх викликів. [Підсумковий доказ](docs/evidence/hermes-coach-local-acceptance-2026-10-25.json), [пакет і порядок встановлення](docs/deployment/hermes-coach-02.md). Розгортання ще не виконано: Mac заблокований, перевірка Keychain о 22:10 UTC завершилася таймаутом. Дозвіл уже є, потрібен доступ після ручного розблокування. Нових модельних викликів чи серверних записів немає. G01 погоджено, G02–G11 очікують релізу й приймання. Журнал2254 уже у main через PR29; підсумковий журнал0003 перенесено через [PR30](https://github.com/MILSPIL/nutrition-app/pull/30), main `53a6134d53de0d5bf8305533b594b6861f16ea3e`. Обидві CI успішні; source/main/origin-main blob `77d7be17fdf5aa8d2116fecb82de78b9a7a42c5f` однаковий, у main додано лише журнал. Продуктовий код залишається у своїй гілці. Нижче історія попередніх рішень і гейтів.

2026-10-24: Юрій погодив виконання HERMES-COACH-02/I01 до робочого результату на ntzg.pp.ua, перенесення журналу й необхідні перевірки/розгортання. Старт codex/hermes-coach-overnight від6d600e6. Моделі й чинний$5 cap збережені; Telegram до приймання лишається, вебпам’ять read-only. Доказ дозволу: останнє повідомлення власника й розділ «Дозвіл на виконання» плану.

2026-10-24: підготовлено HERMES-COACH-02 з побутовими порціями, порадами за свіжим днем, автоматичним «вчора», плаваючим викликом та контрольованим приватним контекстом. [Специфікація](docs/superpowers/specs/2026-10-24-hermes-coach-next.md) і [план](docs/superpowers/plans/2026-10-24-hermes-coach-next.md) пройшли незалежне документне рев’ю D01–D06; реалізацію доповнення не погоджено. [Звірка Claude/Codex](docs/evidence/hermes-coach-plan-review-2026-10-24.json):9 підтверджених і3 часткових зауваження враховано. Структурний baseline відтворено на Node24.22.1 без мережі: невідома порція блокується, явна повна оцінка проходить, завеликий контекст відхиляється. [Доказ](docs/evidence/hermes-coach-baseline-2026-10-24.json). Зал/басейн/історія і абонементи зафіксовані наступними окремими етапами. G01 нової межі pending, попередні дозволи збережені; продуктового коду не змінено.

2026-10-24: причина повільних іконок підтверджена публічними вимірами: три PNG 1024px, разом2396262bytes, 3748–4123мс, no-store. [Доказ](docs/evidence/category-icons-network-2026-10-24.json). Запропоновано окремий I01: оптимізовані versioned assets без глобальної зміни server cache; ще не реалізовано. Власну ізольовану вкладку закрито.

2026-10-24: окремо погоджене довантаження приватного щоденника завершено, збережено додатковий наявний запис згідно з уточненням власника. Повне повторне читання сервера й перевірка в застосунку пройдені; старі дні та старий імпорт не змінювалися. Зашифровані резервні копії й деталізація лише локально поза Git/Indexer; тимчасовий токен, login-helper і власна вкладка прибрані. Це запис даних, не розгортання чи приймання тренера; модельних викликів не було.

## Чат із Hermes-тренером, 2026-10-24

2026-10-24: локальні кроки 0–7 HERMES-FOOD-01 завершено на ce62052, незалежне рев’ю H01–H10 пройдено. Чат із текстом/голосом/фото, пошук їжі, уточнення, нотатки, одна «Додати» й підтвердження пам’яті перевірені; приватний профіль не підключався. Точний CI40099514295 успішний, 250 тестів застосунку; локально150 серверних. Linux Hermes/systemd:2 CPU/2 GiB/45с, пік311238656 bytes, OOM0, витоків медіа0. Вимкнений пакет:209 файлів застосунку/31726 runtime, всі хеші й5 HTTP-перевірок упакованого API пройдено. [Докази](docs/evidence/hermes-food-local-acceptance-2026-10-24.json), [пакет і наступні дозволи](docs/deployment/hermes-food-local.md). Журнал1326 у main, продуктовий код лише у feature-гілці. Приватні профіль/API/ключі/$5/сервер не зачіпалися; H11, B/C, G02–G11 і кінцеве приймання залишаються відкритими. Нижче історія окремих етапів.

2026-10-24: крок5 локально перевірено, незалежне рев’ю PASS. Чат із текстом, явним записом голосу, фото, прев’ю, нотатками й окремим підтвердженням пам’яті. 249 Jest + нова TTL-регресія,123 server PASS/10 майбутніх TODO,7 rules; браузер31 перевірка на375/390/1366: overflow0, дельти країв0, відступ16px. Доказ: [чат](docs/evidence/hermes-chat-local-2026-10-24.json). Далі6–7: чистий Linux-прогін2CPU/2GiB/45s та вимкнений пакет; живі API/профіль/сервер не зачіпалися.

2026-10-24: локальний крок4 перевірено: версійні чернетки, атомарні нотатки/перетворення, поетапний writer v3, підтвердження пам’яті,30-денне очищення й захист від повернення видаленого чату з backup. 228 Jest,47 old-writer і5 rules перевірок; actual Hermes8 fake calls/0media leaks. Доказ: [чернетки й нотатки](docs/evidence/hermes-drafts-local-2026-10-24.json). Обидва незалежні reviewers дали PASS, storage19/19; далі UI та кроки5–7. Живі дані/ключі/API/сервер не зачіпалися.

2026-10-24: крок3 має незалежний PASS. Публічний зафіксований USDA індекс13588 записів,53 неповних;13 тестів джерел/одиниць/приготування, повторний повний імпорт дає однаковий SHA256. Виправлено знайдені рев’юером пріоритет cooked та зняття brand-обмеження повторним пошуком. Доказ: [пошук їжі](docs/evidence/hermes-food-lookup-2026-10-24.json). Далі локальні4–7; якість живої моделі й продуктове приймання pending.

2026-10-24: локальний крок2 завершено, незалежний Codex reviewer не має відкритих зауважень. Owner-only шлюз, durable replay/leases, спільний бюджет, окремі deadlines і cleanup перевірені зі справжнім pinned Hermes та підставним провайдером: 88 PASS, 10 майбутніх TODO, 8 fake calls; незалежний scan114 фрагментів, 0 витоків. Доказ: [шлюз](docs/evidence/hermes-gateway-local-2026-10-24.json). Далі локальні3–7; живі API, приватний профіль, сервер і продуктовий main не зачіпалися.

2026-10-24: ранній локальний крок1 HERMES-FOOD-01 пройшов незалежне Codex рев’ю. Actual pinned canonical Hermes передає всі синтетичні файли тренера й фото, допускає лише6 tools, виконує stop/replay/delete. Native DELETE лишав медіа; вузький privacy wrapper після повної зупинки worker усуває залишки,12 failure-тестів PASS. Доказ: [runtime gate](docs/evidence/hermes-runtime-gate-2026-10-24.json). Продовжуються локальні2–7; повний продукт, live APIs, приватний профіль та ресурси Linux цим не прийняті.

2026-10-24: Юрій явно погодив HERMES-FOOD-01 кроки 0–7 і А1–А4, перенесення журналу1326. Старт локальної реалізації у codex/hermes-food-chat-local від94ea293. Приватний профіль/модельні API/Keychain/$5/сервер/production Firebase заморожені; B/C не дозволені. Установлений Hermes має інший HEAD; лабораторна копія вилучена з погодженого SHA3f2afed без зміни встановленого дерева. Журнал1326 уже в main: PR27/2a71687, точний blob перевірено. Крок0 має два фактичні red (H01/H03), 4 контрактні PASS і 10 інтеграційних TODO; runtime gate пройдено окремим блоком вище.

2026-10-24: Юрій обрав одразу чат із наявним Hermes-тренером, текст/голос/фото та автоматичний пошук або явну оцінку домашніх страв. Погоджено тільки специфікацію й план. [HERMES-FOOD-01](docs/superpowers/plans/2026-10-24-hermes-food-chat.md) пройшов звірене Fable-рев’ю (8 зауважень враховано), незалежне документне приймання D01–D06 пройдене 6/6, план готовий на погодження; локальні 0–7 та зовнішні B/C ще не дозволені. [Специфікація](docs/superpowers/specs/2026-10-24-hermes-food-chat.md) розділяє кураторський контекст Hermes і підтверджений щоденник SciSense. Діагноз на d9a57b0: немає lookup/порожнього текстового вводу, null БЖВ блокують; справжній SSR/function probe без мережі підтвердив ці обмеження. [Докази](docs/evidence/hermes-food-plan-2026-10-24.json). Це не повтор живої помилки користувача і не приймання майбутньої реалізації.

Журнал1640 перенесено в main через PR26, merge17a460b; обидві CI успішні, source/main/origin-main blob ffec2696801c94b00617f02f47d12db008c52815 однаковий, diff лише один журнал. Продуктовий код не переносився. У новій гілці codex/hermes-food-chat-plan лише документація відd9a57b0. Код продукту, приватний профіль/Keychain, модельні API, $5, сервер і production Firebase не змінювалися. Діагностичний fixture збережено в docs/evidence; CI40086091582 на fa5bc10 має 3/3 SUCCESS. Нижчі записи про «без Hermes» описують попередні етапи; зараз дозволено план його інтеграції. G01 нової розширеної межі очікує погодження плану; інші Gxx pending, старе погодження пілотних порогів зберігається.

## План явного запису й денних літер, 2026-10-23

2026-10-23: завершено погоджені локальні кроки 0–6 VOICE-LETTERS-01. Кандидат 1.8.0, `53248f70660c1c1b6fdf4cd6278a72f17928c6fd`, гілка `codex/voice-plan-letters`: явна «Почати запис», AI-відповідник у чинному аналізі, необов’язкові літери та денні частки, атомарний запис і відновлення unknown. Незалежне приймання локальних L01–L09 PASS; точний CI39962158744, 3/3 успішні. 223 Jest, 43 Worker, 47 demo-store, 47 server, 38 rules, 162 браузерні та 10 упакованого API перевірок PASS. Fable-рев’ю завершене, підтверджені дефекти виправлені. [Докази](docs/evidence/voice-letters-local-2026-10-23.md), [пакет і порядок наступного етапу](docs/VOICE-LETTERS-RELEASE.md). П’ять погоджених журналів у main через PR25/9bd8629; продукт у main не переносився. Новий журнал реалізації лише у feature-гілці до окремого дозволу. Картка Code Indexer оновлена, але open через ручний гейт закриття. Крок 7, реальні API, ключі, $5 і сервер не зачіпалися. G02–G11 pending; L10 та фізичний телефон не прийняті.

## Голос і фото на ntzg.pp.ua, 2026-10-23

2026-10-23: завершено окреме погоджене перенесення особистого щоденника на чинний сайт. Результат підтверджений повним серверним перечитуванням і браузерною перевіркою; код, моделі та розгортання не змінені. Приватні дані й зашифровані резервні копії поза Git. Доказ операції: журнал `2026-10-23-1403-codex-gpt-6-private-diary-import.md`; пілот і приймання Gxx залишаються pending.

2026-10-23: на https://ntzg.pp.ua активований SciSense 1.7.0, release `9f2759ba3fa55ae74436865a1635893f8c6717d5`. Groq Free `whisper-large-v3` перетворює голос на текст, прямий Anthropic `claude-sonnet-5-5` розбирає їжу та фото упаковки. Сервіс працює на сервері незалежно від Mac, Node 24.22.1, 1 CPU / 2 GiB. Оновлені новини, вісім іконок і звіт із прев’ю/копіюванням збережені; Hermes ще не підключений. Доказ: [реальна перевірка](docs/evidence/voice-photo-live-2026-10-23.json), [точний CI](https://github.com/MILSPIL/nutrition-app/actions/runs/39923287970), усі три перевірки успішні.

Реальний синтетичний запис українською розпізнано за 3193 мс; Sonnet прочитав етикетку за 4512 мс, точно повернув основу 100 г та порцію 200 г: очікувані 106 ккал, білки 6 г, жири 5 г, вуглеводи 8 г. Окремий голос без фото визначив продукт і порцію та чесно запросив етикетку/бренд/жирність. Один безкоштовний і два платні запити, особистий щоденник не змінювався. Чинний єдиний ліміт $5 перенесений без скидання; зарезервовано 166108 мікродоларів ($0.166108), незавершених викликів 0. Це консервативний резерв застосунку, не фактичний рахунок провайдера.

Тимчасовий адміністратор відкликаний, відсутність перевірена, три його секрети та тимчасовий Firebase ID-token видалені. Після відкликання 28 публічних файлів збігаються з релізом, три варіанти HTML та всі іконки правильні, три сусідні сайти HTTP200, API повертає `inferenceEnabled=true`. Ключі на сервері зашифровані. Перевірки відновлення: 55 тестів activation helper та 14 тестів recovery, незалежний Codex без P1/P2.

Дозвіл Юрія на [MORNING-READY-01](docs/superpowers/plans/2026-10-23-morning-phone-ready.md) і конкретний тимчасовий доступ виконано. Межі надалі: один $5, Groq Free без платного перемикання, без Hermes, main/PR8/16 та глобальних серверних змін. Наступний крок: проба справжнім мікрофоном і камерою телефона, потім погоджений 7-денний пілот. G02–G11 та приймання продукту залишаються pending. Попередній приватний інцидент конфігурації Firebase відкритий; не вважати його усуненим. Нижчі датовані freeze/blocked-записи є історією.

## Виконання NTZG-DEPLOY-03, 2026-10-22

Юрій прямо погодив етапи **0+A+B** та перенесення журналу 2146. Модельні ключі, $5 і етап C залишаються замороженими. Етап 0 завершено: Node 24.22.1, класифікація npm audit, повна перевірка SHA bad8217 і готового пакета. Адміністративні дії A/B дозволені лише в конкретних межах [плану](docs/superpowers/plans/2026-10-22-ntzg-deployment-approval.md), після відповідних gates і backup/restore. PR8/16 не зливаються.

Журнал 2146 перенесено окремим [PR24](https://github.com/MILSPIL/nutrition-app/pull/24), main `5a6f335ab7e92dd038b00bf0ff4e557034ed8e5a`; єдиний файл, exact blob `6c30dcf19596586029c25c927173e5be712419bc`, CI 2/2 успішні. Попередні CI `39835856758`/`39835848663` завершилися успішно на `3ca6e8a`. Нижчі розділи є історією; попередній freeze сервера замінено цим дозволом, freeze моделей і бюджету чинний.

2026-10-23: SciSense опублікований на https://ntzg.pp.ua, реліз bad8217, ізольований Node 24.22.1. 0/A завершені; B встановив сайт із вимкненим inference API. Firestore writer fence перевірений двома послідовними раундами: нові записи/оновлення дозволені, обидві старі мутації HTTP403, контрольні дані прибрані. HTTPS Full (Strict), публічні HTML/CSS/JS збігаються з релізом, мобільний екран входу 390×844 без помилок і переповнення. Три сусідні сайти HTTP200; OLS перезавантажений один раз, глобальний конфіг незмінний. Старий Brotli HTML усунений лише зміною mtime власного index.html, його байти незмінні. Тимчасовий адміністратор відкликаний, відсутність підтверджена; токен контрольного Firebase-входу видалений. Повний Google-вхід саме з телефона ще не перевірений. C, модельні ключі та $5 заморожені; G02–G11 pending. Є незакритий приватний операційний інцидент конфігурації, усунення не підтверджене. Доказ: docs/evidence/ntzg-execution-2026-10-22.json; приватні квитанції та опис інциденту збережені поза Git.

## Пакет на погодження NTZG-DEPLOY-03, 2026-10-22

Журнал1440 перенесено в main через [PR23](https://github.com/MILSPIL/nutrition-app/pull/23), merge `f31f061be4d8b16e97067932fcc26b43d25666c6`; лише один файл, blob збігається, CI 2/2. Продукт PR8/16 не зливався.

Підготовлено [конкретний план](docs/superpowers/plans/2026-10-22-ntzg-deployment-approval.md), приватний runbook, manifest, 163-файловий архів f9 з SHA256, перевірені Node archives. Перевірка упакованого API8/8, зовнішніх fetch0, runtime npm audit0; кореневі залежності мають99 advisories, їх досяжність має бути класифікована до встановлення. [Докази](docs/evidence/ntzg-deployment-package-2026-10-22.json). Незалежний Codex підтвердив D01–D08. Виправлено два порядки дій: maintenance до rules/fence та receiver inactive/check до локального export.

До встановлення потрібний Node security update24.11.1→24.22.1 від21.10: окрема локальна проба8/8 API+47/47server успішна, але pins/повний Linux CI/новий SHA ще не змінені. План: 0 runtime+CI → A погоджений доступ/інвентар → B сайт із вимкненим API → окремий C ключі/чинний ledger/активація. Root transport для receive потребує окремого підтвердження, звичайний admin SSH із sudo його не доводить. Серверні поля null; поточні keys/$5/server frozen, G02–G11 pending. Документ на погодження не означає виконання його команд. Нижчі розділи є історією.

## Локальні доробки розгортання, 2026-10-22

Три погоджені локальні доробки завершено: бар’єр запису для старих вкладок Firestore (`d08e433`), операційний CLI перенесення чинного бюджету та credentials (`35f0976`), безключовий systemd-старт з окремою активацією (`02bf771`). Незалежні рев’ю Codex пройдені. [CI 39775149334](https://github.com/MILSPIL/nutrition-app/actions/runs/39775149334) успішний на `02bf771`: усі три jobs, чотири браузерні сценарії та збірка. Перевірено 38 правил, 26 тестів сховища, 123 застосунку та 47 серверних; справжній systemd пройшов 8/8 сценаріїв на ARM64 локально й x86_64 у CI з незмінними paid/free rows, receipt та anchor після перезапуску.

Окрема правка лише браузерного тесту продовжує локально блокувати діагностичне зображення Firebase SDK та фіксує його окремо. Інші сторонні запити лишаються помилкою. Після уточнення форми запиту повторно пройдено 26/26 STT-only перевірок із нульовим резервом коштів і підтвердженим прибиранням. [Докази](docs/evidence/local-deployment-fixes-2026-10-22.json), [systemd](docs/SYSTEMD-VALIDATION.md), [перенесення бюджету](docs/BUDGET-TRANSFER.md), [перехід writers](docs/WRITER-TRANSITION.md).

Погоджений журнал 1308 перенесено в main через PR22, merge `8e57aea00da4a6c11964e1829b8342d52e3299d8`; CI успішні, blobs збігаються. Новий журнал 1440 лишається у продуктовій гілці. Ключі, $5 і сервер не використовувалися; продукт PR8/16 не злитий. Наступний етап: завершення конкретних серверних передумов і погодження встановлення; реальний телефон та G02–G11 ще не прийняті. Нижчі датовані розділи є історією попередніх етапів.

## Підготовка ntzg.pp.ua, 2026-10-22

Два погоджені журнали Groq перенесено в remote main через PR21, merge `96a1a5fda32a45c5e9ba897e467b70a52a552852`; обидва CI успішні, blobs збігаються з джерелом. Продуктовий код PR8/16 не зливався.

Поточний план: [NTZG-DEPLOY-02](docs/superpowers/plans/2026-10-22-ntzg-deployment-preparation.md). Незалежний Codex підтвердив три незакриті локальні частини: безключовий systemd-старт, операційний adapter бюджету/credentials і перехід старих Firestore writers. Незалежне рев’ю плану P01–P07 PASS на 0b64784. Пакет встановлення ще не готовий; серверні передумови також не підтверджені повністю. Детальний операційний план та інвентар збережено лише в ігнорованому локальному runtime.

Докази перенесення й стану: `docs/evidence/ntzg-deployment-preparation-2026-10-22.json`. Модельних викликів/витрат і серверних змін 0; LIVE false, G02–G11 pending. Наступний крок: завершити вже погоджену локальну підготовку та винести конкретне розширення доступу на окреме погодження. Нижчі датовані розділи є історією.

## Локальна реалізація Groq Free, 2026-10-22

За прямим дорученням Юрія реалізовано Groq `whisper-large-v3`, мовний вибір auto/uk/ru, режим перевірки лише голосу та вимкнений серверний пакет без локальних ваг. Коміти: 6b0c9dd (адаптер/квоти), 888d0e4 (UI), dab68d5 (runtime/CI). Sonnet лишається в Anthropic; нових живих API-викликів, читання модельних ключів, витрат $5 або дій на сервері немає. Чинний ledger збережено, Groq резервує 0; спільні квоти 6/хв, 30/UTC-добу, один активний запит.

Незалежно перевірені 123 тести застосунку, 39 Worker, 27 server, 17 phone-lab; браузер full 28/28, STT-only 25/25, збірка `/meal-api` успішна. Мобільні відхилення меж 0 px, проміжок 10 px. CI 39676485745 на dab68d5 успішний: повний набір, чотири браузерні сценарії та збірка; окремі 35 Linux-перевірок за 1560 мс у 1 CPU / 2 GiB без мережі або ключів. Докази: `docs/evidence/groq-free-implementation-2026-10-22.json`, журнал `2026-10-22-0012-codex-gpt-6-groq-free-integration.md`, інструкція `docs/GROQ-FREE-SETUP.md`. Успадковані 404 трьох іконок записані окремо.

Наступний крок: погоджений особистий тест Groq Free/ZDR, потім конкретна серверна інвентаризація та пакет розгортання. LIVE вимкнено; PR8/16 лишаються чернетками. G02–G11 та реальний телефон не прийняті. Нижні записи відображають історію, старий платний варіант STT-API-01 замінено Free-доповненням.

## Перша безкоштовна Groq-проба, 2026-10-21

GROQ-FREE-SMOKE-01 пройдено за прямим дозволом Юрія: один синтетичний український WAV 7.2758 с (macOS Lesya), Groq whisper-large-v3, language=uk, без текстової підказки й повторів. HTTP 200 за 0.621916 с разом із мережею; правильно збережені 3/3 продукти, кількості та одиниці. Відмінності тільки у форматі чисел і «мл». API-квота 2000/добу, залишок 1999, відповідає Free; очікувана плата $0, рахунок незалежно не перевірений. Доказ: docs/evidence/groq-whisper-free-2026-10-21.json. Anthropic-викликів 0, $5 і сервер не чіпали. Це одна синтетична проба: телефон, фото, шум, ZDR, інтеграція та G02–G11 лишаються pending. Пропозиція 20 викликів/платного ліміту STT-API-01 не погоджена цим дозволом.

## Наступний варіант голосу на погодження, 2026-10-21

Після невдалої small-проби підготовлено [STT-API-01](docs/superpowers/plans/2026-10-21-scisense-stt-api.md): рекомендовано Groq whisper-large-v3 + чинний Sonnet 5.5; Node API 1 CPU / до 2 GiB, без локальних ваг. Платний тариф Groq $0.111/год, пропозиція 20 викликів (10 лабораторних + 10 на телефоні), стеля $0.10 окремо від чинних $5 Anthropic. Голос передається Groq, потрібна перевірка ZDR. Ціни/арифметика й 9 публічних джерел звірені. Claude Fable перевірив план: 5 підтверджених і 4 часткові зауваження враховано; повторне документне рев’ю Codex підтвердило R01–R05, блокерів документа немає. Доказ: docs/evidence/stt-api-proposal-2026-10-21.json. Це лише пропозиція: користувач її ще не погодив, код/ключі/бюджет/сервер не змінювалися; критерії Goal лишаються pending.

Журнал пропозиції 2257 перенесено в main через [PR20](https://github.com/MILSPIL/nutrition-app/pull/20), merge bfa073aab06a595bf5fac451de2a92b34e58c132, 2026-10-21 20:04:23 UTC. Обидві CI-перевірки успішні; SHA256 джерела, локальної main й origin/main однаковий: 84e0f5b4af08a2c27ece691d22e18449072e48ec60e15c36298cc82361f93f98. У main перенесено лише журнал, код і новий провайдер не активовані.

## Результат проби Whisper small-q5_1, 2026-10-21

STT-SMALL-01 виконано в [CI 39662207789](https://github.com/MILSPIL/nutrition-app/actions/runs/39662207789) на bf8e22d: фактичні 2 CPU / 2 GiB / 45 секунд, перевірені всі 6 українських/російських записів 5/30/90 секунд. Усі умови виконали 0/6: два завершення за таймером, один порожній результат, у трьох не підтвердилися продукт і 200 г. Пік пам’яті 493.9–531 MiB без OOM; 4/4 захисні сценарії й очищення пройдені. Linux stdout-дефект виправлено; 10/10 Linux-тестів та [перевірка застосунку](https://github.com/MILSPIL/nutrition-app/actions/runs/39662207602) успішні. Незалежний рев’юер звірив метрики та 9 перевірок складання WAV, очевидного дефекту не знайшов. Доказ: docs/evidence/linux-whisper-small-preparation-2026-10-21.json. Якість справжнього голосу, синтетичного озвучення та автоматично визначеної мови не оцінена. Наступної моделі чи ресурсів не вибрано. Ключі, $5 і сервер не використовувалися; Sonnet і виробнича конфігурація незмінені. G02–G11 та розгортання очікують доказів.

Журнал попередньої проби повністю в main через PR18, merge 5dcd96dd564a475b9393deb420ccd73fba710e38; дві CI-перевірки успішні, SHA256 джерела, локальної main та origin/main однаковий: 17ddbdaccd7c8120eeb70019c3133dc9a2b0de8a8ea69f7d6bd8381b00e1b85e. Журнал 2227 із результатом small також перенесено через PR19, merge 79cd529dfea439abd5137479b6c97b8794623366; дві CI-перевірки успішні. Джерело, локальна main й origin/main мають однаковий SHA256 156ab4c3c6c77424dd69ed5fa2831957b5c36f5de3fe545825b835b08f2731d9. Продуктовий код у main не переносився.

## Стан до проби small, 2026-10-21

Локальні Node API, G04 protocol/UI та синтетичний budget/runtime реалізовані. Докази: server20/20, G04 rules29/29, застосунок99/99, власний браузер request/accept/revoke і незалежні рев’ю; docs/evidence/*-preparation-2026-10-21.json. LIVE=false, UID allowlist порожній, ключі/$5/production не використовувалися.

Linux CI39590783755 зібрав pinned Whisper, але всі6 UA/RU fixtures5/30/90s перевищили45s на1CPU/2GiB. OOM не було, очищення і4 негативні сценарії пройдені, synthetic systemd255 encrypted credential PASS. Це блокер готовності, модель і ресурси не змінено. TLS-переносимість виправлена: CI39611260978 на e22be6a SUCCESS включно з трьома browser flows. Додатковий cleanup regression після незалежного рев’ю пройшов локально10/10 у8ea6f2e, незалежне TLS-рев’ю done. main інтегровано в c2cfecf, build /meal-api і manifest27assets пройшли; PR16 draft, CI39617071772 SUCCESS. Юрій прямо погодив окрему synthetic CI-пробу2CPU зі збереженням моделі/2GiB/45s; CI39620593130 підтвердив2CPU/2GiB, але всі6 записів завершилися за таймером45s; peak774MiB,4controls/cleanupPASS. Діагностика39622898172: усі160044bytes прочитані,89695msCPU за45058ms, отже stdin не завис. Пропозиція STT-SMALL-01 у docs/SCISENSE-SERVER-PREPARATION.md чекає погодження; нову модель не запускали. App CI39622897711 SUCCESS. Production лишається1CPU. Журнал1336 перенесено в main через PR17, merge1e30499338ea2999428ecf8f7ef4f15cbbdc44a2, обидва required CI успішні; нові результати проби буде довезено окремо. CLOUD-PREP-01 і G02–G11 не завершені: performance-рішення, writer fence, точний server inventory/deployment package та реальний телефон попереду. Нижче датована історія.

## Локальна реалізація погодженого серверного пакета, 2026-10-21

Юрій прямо погодив CLOUD-PREP-01 і перенесення журналу. PR15 злитий у main a057bcfce47590c6905d8f0b6f79a327751b6281; source/local/remote journal SHA256 61b1365be545cf4bd8511c32416d9ac7a73fbf60567f365e686569947caabc71, CI 2/2. Codex Cloud повернув environment_repo_access_failed для репозиторію, після чого Юрій прямо обрав локальну розробку. Активна гілка codex/scisense-server-prep від edf4ad8. Серверний API, G04, Linux-перевірки та synthetic budget погоджені; справжні ключі та $5 не чіпати. Хмарну задачу не запущено, Mac потрібен локальному сеансу. Production і merge продуктового коду залишаються за окремим конкретним пакетом. G02–G11 pending.

## Протокол згоди тренера, 2026-10-21

Реалізовано canonical request, атомарне прийняття/відкликання, приватність профілю й каталогу, захист повторів та legacy. Baseline 3/10 PASS; після правок 29/29 emulator PASS включно з mutation. Незалежне g04_protocol_review підтвердило виправлення трьох дефектів і ще 10 SDK-проб. Доказ: docs/evidence/trainer-protocol-preparation-2026-10-21.json. UI/A06 та повне G04 ще pending; live Firebase не змінено.

## Серверний API, перший блок, 2026-10-21

Реалізовано loopback Node transport, справжню Firebase JWT-перевірку та ранні Origin/UID/live відмови, межу тіла/конкурентності й передавання скасування до Sonnet. Перевірки: server8/8, Worker31/31, phone-lab8/8; незалежний server_api_review дав done для цього блока після виправлення двох відтворених дефектів chunked body і раннього JWT. Доказ: docs/evidence/server-api-preparation-2026-10-21.json. G04/серверний ledger/Linux/runtime ще не готові; inference, ключі й production не активовані.

## Оцінка хмарної розробки, 2026-10-21 12:12

Підготовлено один [пакет CLOUD-PREP-01](docs/SCISENSE-CLOUD-PREP.md): реалізація серверного API/G04 та Linux-перевірки в Codex Cloud і GitHub Actions, результатом має бути PR і конкретний пакет розгортання. Публічний repo, code SHA 3d897e13 і успішний Ubuntu CI 39503591637 перевірені повторно. Опубліковане хмарне середовище та task ID ще не підтверджені; поточний чат локальний. Докази й Mac-залежні команди зафіксовано у журналі 2026-10-21-1212. На час цієї оцінки пакет очікував погодження (отримано вище); оцінка не запустила кодову роботу, реальні API, перенесення Keychain чи deployment. Goal/Gxx незмінені.

## План серверного розгортання на погодження, 2026-10-21

Решту 4 журналів перенесено в main через PR13, merge 0834d48d1e650f4eceb5ac55088a2596127d6e1a; SHA256 кожного збігається з джерелом, обидві CI-перевірки успішні. Поточний план: [SciSense на ntzg.pp.ua](docs/superpowers/plans/2026-10-21-scisense-server-rollout.md). Він охоплює локальний серверний adapter, G04, Linux-пакет і репетиції; привілейований install і production мають окремий конкретний пакет на погодження.

Whisper/Sonnet/$5 і домен уже погоджені. Новий native-TLS dry-run повернув 422 DNS-check, custom TLS потребує certificate/key; рекомендується Origin CA + Full (strict). Свіже API-читання підтвердило OLS і активний Starter, але admin SSH, придатний backup і успішний resolved preview ще не доведені. Враховано спільний OLS reload, перезапис vhost панеллю та глобальний Node major. Публічний хост 200, /meal-api/health 404; нового серверного коду, production-змін і платних генерацій у цій підготовці немає. Докази й звірка 10 зауважень Claude записані у журналі 2026-10-21-0036; незалежний Codex підтвердив R01–R05 остаточного плану. План готовий до розгляду Юрієм; документне рев’ю не означає погодження нового коду чи розгортання.

## Спільний доступ до xCloud перевірено, 2026-10-20

Новий Keychain-токен і MCP працюють: REST/MCP 200, установлені launcher-конфігурації Codex та Claude Code перечитані, живе читання MS-WEB успішне; 8 тестів і незалежне рев’ю K01–K05 пройдені. Активні сесії підхоплять MCP після відкриття заново. Журнал2322 перенесено в main через PR11 eaca56c.

Колишня відмова 403 доступу замінена перевіркою custom TLS: dry-run повертає 422 щодо відсутніх сертифіката/приватного ключа. Сайт і серверний API не створені; G04, серверне доповнення, Origin TLS, реальний Sonnet і телефон лишаються наступними етапами. Доказ: журнал 2026-10-20-2339; серверних змін і платних AI викликів 0.

## Поточний стан: серверний запуск, 2026-10-20

Юрій погодив Whisper + Sonnet 5.5, ліміт $5 із Claude-кредитів і підтвердив наявність кредитів. Ціль телефона уточнено: `https://ntzg.pp.ua` на MS-WEB Server. Локальна Wi-Fi лабораторія лишається інструментом перевірки, не цільовим розгортанням.

Адаптер Whisper і прив’язка погодженого бюджету реалізовані: 27 Worker-тестів, 8 Node-тестів, dry-run Worker та build успішні. Реальний pinned Whisper розпізнав синтетичну українську фразу про 200 г кефіру за 2872 мс; Codex-рев’юер підтвердив виправлення stdout. Доказ: docs/evidence/whisper-local-2026-10-20.json. Реальних Sonnet-викликів 0, live binding не активований. Серверний API й телефон ще не перевірені.

Журнал про Sonnet-ключ перенесено в main через PR #10, merge b6c0579, CI пройдено. Код PR #8 лишається окремим. Read-only xCloud підтвердив MS-WEB, 4 ядра/8 ГБ RAM, Node не встановлений, окремого SciSense-сайту немає. Cloudflare DNS веде на MS-WEB; edge HTTPS 200, SSL full. G04 та D01–D07 лишаються гейтами перед релізом. Подальші датовані розділи описують історію. Доповнення для незалежного від Mac голосу: [серверний план](docs/superpowers/plans/2026-10-20-ntzg-whisper-addendum.md), ще до погодження нового серверного коду.

2026-10-20: серверне доповнення пройшло незалежне рев’ю N01–N05; розрив спільного $5 бюджету закрито в плані. Юрій попросив спільний xCloud-доступ для агентів: права й прихований ввід у Keychain підготовлені; новий токен і MCP-підключення ще не перевірені. Налаштування Codex/Claude проінвентаризовані, чинний браузерний вхід Claude не змінено. Доказ: журнал 23:22 та офіційна документація xCloud MCP.

## Sonnet і окремий ключ, 2026-10-20

Юрій вибрав Sonnet та окремий ключ SciSense у Default. Keychain запис знайдено; Models API повернув 200 для claude-sonnet-5-5 із підтримкою зображень/JSON outputs. Адаптер Sonnet перевірено локально: 25 Worker-тестів, 88 тестів застосунку й обидві збірки успішні; незалежний Codex підтвердив S01–S05 без зауважень. Новий консервативний резерв $3.039200, пропонована стеля $5 ще не погоджена. Генерацій 0, залишок кредитів не перевірений; Whisper і live binding не реалізовані. Доказ: [пакет погодження](docs/VOICE-PHOTO-LIVE-APPROVAL.md), workers/meal-parser/test/providers.test.js. Нижче залишені історичні пропозиції до вибору Sonnet.

## Підготовка реальних API, 2026-10-20

2026-10-20: Юрій прямо підтвердив «Claude Code / Anthropic» як сервіс зі щомісячними API-кредитами. Тариф, організація та баланс ще не перевірені; вибір B/$0.25 і платний запуск не погоджені. Доказ: відповідь на уточнення сервісу в поточному чаті.

За запитом Юрія підготовлено [моделі, бюджет і матеріали на погодження](docs/VOICE-PHOTO-LIVE-APPROVAL.md): Claude-кредити підтверджено офіційними умовами, особистий баланс/організацію ще не перевірено. Варіант A: Haiku 5.5 + OpenAI transcription, сукупна стеля $1, окрема оплата звуку; B: локальний Whisper + Haiku, $0.25 кредитів. Калькуляція чинного reservation() підтвердила $0.451960 резерву для 30 базових викликів A; 16 API/бюджетних тестів пройдено, викликів провайдерів 0. Конфіг pending/live=false. Поточна рекомендація B відповідає вимозі використати тільки Claude-кредити. Ключі API SciSense, локальний Whisper, витрати та реальний запуск ще не підключені. Локальний HTTPS/Auth-канал реалізовано окремим наступним блоком нижче. Доказ: docs/evidence/voice-photo-api-proposal-2026-10-20.json. Це продовження погодженого плану, не завершення G05/G07/G11.

## Лабораторний вхід для телефона, 2026-10-20

[PHONE-LAB.md](docs/PHONE-LAB.md): HTTPS на приватній адресі Mac, одноразове сполучення, окремий тестовий UID і demo Auth/Firestore proxy, ключ TLS у Keychain. CLI тільки live=false. 88 Jest, 3 інтеграційні Node-тести захисту/SQLite та 10 браузерних перевірок із підставними моделями пройшли; звичайна production-збірка також успішна. Реальний телефон, його TLS-довіра, акаунт і оплачувані API ще pending. G07 не закривається браузерною фікстурою. Доказ: docs/evidence/phone-lab-2026-10-20/.

## Активна реалізація, 2026-10-20

Юрій погодив план і пороги пілоту. Голос та два фото локально реалізовано в прикріпленому дереві scisense-product-goal, гілка codex/voice-photo-entry, код c9f3ab3. 88 тестів застосунку, 17 Worker і 17 Firestore emulator пройдено; збірка й dry-run Worker успішні. Браузерні 25 перевірок і числове вирівнювання підтверджені на синтетичних даних; перевірки GitHub CI успішні для de07986. Поточний стан перевірок і змін: [PR №8](https://github.com/MILSPIL/nutrition-app/pull/8). Незалежні Codex та Claude, підтверджені дефекти виправлено. Докази: [звіт перевірки](docs/VOICE-PHOTO-VALIDATION.md), журнал 2026-10-20-1600.

Goal активний: G01 passed, G02–G11 pending. Реальні API/телефон, доступ G04, приватний пілот і production не виконані. Усі нижчі датовані розділи є історією попередніх етапів, а не поточним дозволом на код чи реліз.

## Перевірений стан на 2026-10-20

- 2026-10-20: підключено індекси `nutrition-app` і `nutrition-app-scale`; перевірено пошук символів та `firestore.rules`. Код застосунку під час перевірки не змінювався.
- Основне дерево до перевірки: `codex/stabilize-core-foundation`, коміт `7ddf42b`; налаштування індексатора й журнал зберігаються окремо в `codex/codeindexer-audit`.
- Продовження голосового введення: сусіднє дерево `../nutrition-app-scale`, гілка `feat/voice-input`, коміт `d51edec`. Його `.indexer.toml` є локальним налаштуванням цього робочого дерева.
- GitHub підтвердив злиття PR #2 зі шкалою калорій і PR #3 із виправленням Firebase Hosting. Стан розгорнутого застосунку цією перевіркою не встановлено.
- Node `24.11.1`: базове дерево має 21/21 успішний тест; голосове введення має 40/40; обидві збірки успішні.
- Локальні сценарії доступу Firestore виявили дефекти, які потрібно виправити до наступного релізу. У гілці голосового введення локально не задано `REACT_APP_MEAL_PARSER_URL`; наскрізний виклик AI не перевірено.
- Детальний локальний звіт: `tmp/codeindexer-audit/2026-10-20-review.md`. Ця тека виключена з Git та індексу; загальні задачі продовження збережено в Code Indexer.
- Пріоритет першого аудиту було змінено подальшим рішенням Юрія: див. поточний пріоритет голосу й фото нижче.

## Новий домен і цільове розміщення, 2026-10-20

- Юрій визначив `ntzg.pp.ua` новим доменом застосунку та власний `MS-WEB Server` в xCloud (OpenLiteSpeed) цільовим сервером. Адреса підтверджена повідомленням і знімком панелі; технічні ідентифікатори залишені поза публічним Git.
- Домен доданий у Cloudflare на безкоштовному тарифі; створений один проксований A-запис на погоджений сервер. Запис перевірено через API та кабінет; повторне читання API підтвердило стан зони active, активовано 2026-10-20 о 16:15:50 Europe/Kiev. NS: `joyce.ns.cloudflare.com` / `kayden.ns.cloudflare.com`.
- 2026-10-20, повторна перевірка: усі три авторитетні сервери pp.ua (ns1/ns2/ns3.uadns.com) уже делегують ntzg.pp.ua на joyce.ns.cloudflare.com і kayden.ns.cloudflare.com; обидва сервери Cloudflare повертають ту саму пару з авторитетною відповіддю. О 16:17 Europe/Kiev Google DNS і Cloudflare DNS через HTTPS також повернули нову пару; первинна затримка кешів на цих двох сервісах уже минула.
- Підключення домену не означає розгортання: сайт/сертифікат у xCloud, перевірка входу Google і публікація застосунку ще попереду. Чинний код, Firebase Auth/Firestore та старий Hosting не змінювалися. Міграція backend не погоджувалася.

## План розгортання на MS-WEB Server, 2026-10-20

- На прямий запит Юрія підготовлено [проєкт плану](docs/superpowers/plans/2026-10-20-ntzg-deployment.md): Static на MS-WEB Server, чинні Firebase Auth/Firestore, окремий Worker голосу/фото; реліз за SHA, TLS, маршрути, сумісність старих writers і відкат. План ще не є дозволом на виконання.
- 2026-10-20 о 16:43: авторитетні NS та Google/Cloudflare DoH підтвердили нове делегування; HTTPS через актуальні Cloudflare IP повернув 200 без вимкнення перевірки сертифіката. Локальний DNS ще кешував parked NS. HTTP 200 не ідентифікує реліз і не доводить origin TLS/Full (strict).
- G04, реальний телефон/API та інтегрований release SHA лишаються гейтами публікації. Інвентаризація xCloud/SSH і конкретні шляхи ще попереду; цього разу server/config/Firebase/API не змінювалися.
- 2026-10-20: пакет плану, статусу та журналу підготовлено у [PR #9](https://github.com/MILSPIL/nutrition-app/pull/9); Юрій прямо погодив перенесення цих трьох документів у main. Доказ підготовки: дві проби специфікації, незалежне рев’ю Codex P01–P06 без залишкових зауважень; обидві CI-перевірки тестів і збірки для `2ca7cf8` успішні. Код незмінний. Дозвіл на перенесення документації не є дозволом на розгортання.

## Поточний пріоритет: голос і фото, 2026-10-20

- Юрій визначив першу задачу: мікрофон на головному екрані, запис звуку в додатку, API-розбір та фото упаковки в тому самому першому етапі. Підтверджено коротке прев’ю та одну кнопку «Додати».
- Goal objective_e45aa8ac1aa3 оновлено до 11 критеріїв: додано G11 для фото, G05 вимагає справжнього аудіо; G09 вимірює успішні спроби без ручного пошуку/введення БЖВ. На етапі підготовки всі критерії були pending.
- Перший етап: голос + фото на ізольованих тестових даних. Доступ клієнт/тренер став етапом 2 і залишається обов’язковим до приватного пілоту/релізу. Старий план доступу не погоджений для коду.
- Нові документи: docs/superpowers/specs/2026-10-20-voice-photo.md і план поруч. На той момент технічний план ще потребував погодження; погодження отримано перед реалізацією вище. Наявний текстовий парсер і 40 тестів голосової гілки не доводять запису звуку або роботи фото.
- Доказ вимоги: повідомлення Юрія та дві явні відповіді в чаті; факт відсутності медіа перевірено у VoiceInputModal.js, mealParser.js та Worker. Код і production не змінювалися.
- Підготовку перевірено: дві проби специфікації, зауваження Claude звірені й враховані, незалежний Codex-рев’юер підтвердив 8/8 критеріїв документів/черги. Журнал 2026-10-20-1247; PR #6. Це не проходження Vxx/Gxx і не погодження коду.

## Попередня редакція мети, до уточнення голосу й фото

- 2026-10-20: за запитом Юрія сформульовано Goal `objective_e45aa8ac1aa3` для продукту `scisense`: 10 критеріїв, 4 етапи, 5 робочих карток. Доказ: Goal/roadmap перечитані через MCP; канон змісту у `docs/PRODUCT-GOAL.md`.
- На етапі першої редакції Goal мав статус draft, усі критерії pending; погодження межі й порогів отримано пізніше, див. активний стан. Кінцевий продукт приймає Юрій після інтегрованої перевірки та користування на телефоні.
- Юрій погодив spec-flow для доступу. Специфікація: `docs/superpowers/specs/2026-10-20-trainer-access.md`; план: `docs/superpowers/plans/2026-10-20-trainer-access.md`. До явного погодження плану код не змінювати.
- Документацію підготовлено від main `4a8da9b` (код застосунку тотожний `7d49d58`); на цій базі пройшли 26/26 тестів і збірка. Попередні 21/40 тести стосувалися інших робочих дерев, їх не змішувати з цим результатом.
- Попередній журнал перенесено в main через PR #4, merge `4a8da9b`; побайтовий збіг підтверджено, CI пройшла. Goal і план підготовлено в `codex/scisense-goal-spec`, лише документація/індекс, без коду застосунку. Дві проби специфікації та рев’ю Claude завершено; незалежний Codex-рев’юер підтвердив 8/8 критеріїв підготовки.
- Production, масова міграція зв’язків і платні AI-виклики не виконувалися. Голосова гілка `feat/voice-input` лишається окремо.

## Working Language

- За замовчуванням працюй і відповідай українською мовою, якщо користувач не попросив інше.
- Частина процесної документації в репозиторії англійською. Це нормально. Нові робочі нотатки за замовчуванням веди українською.

## Purpose

- Трекер харчування для клієнтів і тренерів.
- Дає змогу логувати прийоми їжі, рахувати БЖВ і калорії, зберігати заміри тіла та ділитися прогресом через Firebase.

## Stack

- React 18
- React Router 7
- Firebase Auth
- Firestore
- Firebase Hosting
- `react-scripts` / CRA
- Tailwind v3, локальна збірка CSS через `src/tailwind.css` і `tailwind.config.js`
- Jest через `react-scripts`

## Local Run

```bash
nvm use
npm install
npm start
```

## Build

```bash
npm run build
```

## Tests

```bash
npm run test:ci
```

## Deploy

```bash
npx firebase-tools deploy --only hosting --project nutrition-tracker-ua
npx firebase-tools deploy --only firestore:rules --project nutrition-tracker-ua
```

## Environments

- Локальна розробка через `npm start`
- Production Hosting: [nutrition-tracker-ua.web.app](https://nutrition-tracker-ua.web.app)
- Firebase project: `nutrition-tracker-ua`

## Architecture Notes

- Клієнтський потік: `src/pages/ClientApp.js`
- Тренерський потік: `src/pages/TrainerDashboard.js`
- Бізнес-логіка та API helper-и: `src/services/`
- Локальні date helper-и: `src/utils/date.js`
- Дані продуктів: `src/data/products.js`
- Правила доступу Firestore: `firestore.rules`
- CI: `.github/workflows/ci.yml`

## Important Paths

- `src/pages/`
- `src/components/`
- `src/services/`
- `src/utils/`
- `src/data/products.js`
- `firestore.rules`
- `firebase.json`
- `README.md`
- `CONTRIBUTING.md`
- `DEVELOPMENT.md`
- `RELEASE_CHECKLIST.md`

## Important Links

- GitHub: [MILSPIL/nutrition-app](https://github.com/MILSPIL/nutrition-app)
- Firebase Hosting: [nutrition-tracker-ua.web.app](https://nutrition-tracker-ua.web.app)

## Working Agreements

- Перед встановленням залежностей і запуском команд використовуй runtime з `.nvmrc`.
- Не пуш у `main` напряму. Працюй через короткі task-branches.
- Один PR має закривати одну чітку зміну.
- Якщо змінюється поведінка, додавай або оновлюй тести.
- Якщо змінюється setup, поведінка або архітектурні домовленості, оновлюй `README.md` або `DEVELOPMENT.md`.
- Перед PR або merge проганяй `npm run test:ci` і `npm run build`.
- Для UI-змін у PR потрібні скріншоти або коротке відео.

## Contacts / Access Notes

- Firebase deploy потребує локально налаштовану авторизацію для `firebase-tools`.
- Project-specific MCP окремо не знайдено. Якщо пізніше з'являться підключення, не записуй секрети, токени чи ключі в markdown.

## TODO / Unknowns

- `package.json` вже має версію `1.6.0`, але `DEVELOPMENT.md` починається з `1.5.0`. Перед наступним релізом варто вирівняти джерела правди.
- Немає окремо зафіксованої процедури release tagging.
- Спільний журнал агентів розміщено в `.agents/journal/`. Журнал перевірки від 2026-10-20 перенесено в `main` через PR #4 (коміт `4a8da9b`); збіг вмісту перевірено. Інші локальні неперенесені записи не входили в це перенесення.
- MemPalace у репозиторії не використовується. Зараз його ігноруємо, поки не з'явиться явний запит або готовий workflow.

## Реалізація голосу й фото, 2026-10-20

Юрій явно погодив план і пороги пілоту. Почато codex/voice-photo-entry від main 3a7034e у прикріпленому дереві scisense-product-goal. Goal активний, G01 passed, інші критерії pending. Доказ: пряме повідомлення користувача; оплачувані API й production не запускалися.

- 2026-10-20: блок 2 голосу/фото пройшов незалежне рев’ю після 8 виправлених findings; 37 unit, 17 emulator, 12 Worker і 6 JWT-сценаріїв. Доказ: журнал 2026-10-20-1600. На той момент медіаінтерфейс був наступним блоком; реальні API й production не запускались.

### 2026-10-21: G04 локальний UI перевірено

Атомарний протокол у 1015846 (29/29 rules + незалежні SDK-проби). Обидва клієнтські вікна використовують спільну згоду й захист повторів; тренерський UI очищає відкликані дані та ігнорує старі відповіді. Незалежний trainer_ui_review: done; Jest 99/99. Браузерний demo-scisense з трьома ізольованими акаунтами підтвердив request/accept/revoke/reconnect/stranger deny, 375/390/1024 px без переповнення. Доказ: docs/evidence/trainer-ui-preparation-2026-10-21.json. G04 кінцевого релізу pending; справжній Firebase не змінено. Далі Linux Whisper і synthetic runtime/budget.

- 2026-10-26T04:39:23.885731+00:00: HERMES-PERSONAL-01: actual Desktop фото перевірене до model body після MIME fix;37 checks/9 OS guarded/7 fake POST,0 real API, exact replay. Linux40269370242 і повний CI40269370275 на b1b4d09 PASS. Нова MIME/proxy дельта ще до окремого CI; production без змін. Доказ: docs/evidence/hermes-personal-desktop-wire-2026-10-26.json.

- 2026-10-26T06:59:36.586544+02:00: HERMES-PERSONAL-01: initial transcript migration native9tests+4OSguards PASS; reviewed V3packager29checksPASS; exact CI/artifact/package ще попереду. PR35 доставив23журнали уmain401e3ff; production беззмін. Доказ: docs/evidence/hermes-personal-migration-2026-10-26.json.

- 2026-10-26T07:37:54.310599+02:00: HERMES-PERSONAL-01: fixed migration operator перевірений15native/CLI tests+4OSguards, fresh review PASS; candidate4621681 package285appfiles/31727runtime і незалежне читання SHA PASS. Новий cold-source Linux pipeline ще до exactCI. Канонічний backup/restore і реальне перенесення не виконані; production без змін. Докази: docs/evidence/hermes-personal-migration-operator-2026-10-26.json і hermes-personal-package-2026-10-26.json.
