# Ember DAO — ЛР 2: реалізація блокчейн-частини

Навчальний прототип DAO для подання, оцінювання й виконання заявок. Веб-інтерфейс українською (чорний, червоний, золотий). Основний сценарій незалежний від UI.

## 1. Що змінилося порівняно з ЛР 1 і чому

Діаграма та специфікація ЛР 1 не надані в поточному завданні. Назва Ember DAO і предметна область прийняті як робоче припущення; наведені зміни — запропоновані, а не підтверджене порівняння. Перед здачею звірте з власною ЛР 1.

| Як було (потрібно звірити) | Як стало | Чому |
|---|---|---|
| Єдина логіка управління | AccessHub, EvidenceRegistry, ProposalBook | Розмежування відповідальності |
| Не визначена політика ML | Результат, версія, SHA-256 вхідного файлу; остаточне рішення адміністратора | Аудит і обмеження шкоди |
| Великі дані | SQLite + SHA-256 у ланцюгу | Менше газу, конфіденційність |
| Не визначена заміна оракула | Номінація + прийняття адресою | Контроль передачі ролі |

## 2. Запуск (Windows PowerShell)

Потрібен Node.js 22.13+ або 24 LTS, npm. IDE не обов’язкова. Розпакуйте архів, відкрийте PowerShell у папці проєкту.

```powershell
npm ci
npm run compile
npm test
npm run coverage
npm run gas
```

Перший термінал залиште відкритим:
```powershell
npm run node
```
Другий:
```powershell
npm run deploy
npm run seed
npm run scenario
npm start
```
Відкрити http://127.0.0.1:3000. Для демонстрації окремого оракула створіть нову заявку через UI, подивіться її номер і виконайте:
```powershell
$env:PROPOSAL_ID="2"
npm run oracle
```
Обрати фактичний ID Pending, а не сліпо 2. Після перезапуску Hardhat node повторіть deploy; це нова локальна мережа. Використовуйте лише вигадані документи. Веб-сервер спеціально прив’язаний до localhost; він використовує незахищені тестові акаунти і не призначений для публічного хостингу.

## 3. Архітектура

```mermaid
classDiagram
  AccessHub <.. EvidenceRegistry : role checks
  AccessHub <.. ProposalBook : role and pause
  EvidenceRegistry <.. ProposalBook : evidence ownership
  class AccessHub {
    admin
    oracle
    pendingOracle
    paused
    setMember()
    proposeOracle()
    acceptOracle()
    setPaused()
  }
  class EvidenceRegistry {
    owners
    register()
    belongsTo()
  }
  class ProposalBook {
    count
    proposals
    create()
    recordModel()
    decide()
    execute()
    expire()
    get()
  }
```

```mermaid
stateDiagram-v2
  [*] --> Pending
  Pending --> Reviewed: Oracle reports
  Reviewed --> Approved: Admin approves
  Reviewed --> Rejected: Admin rejects
  Approved --> Executed: Admin confirms
  Pending --> Expired: deadline
  Reviewed --> Expired: deadline
  Approved --> Expired: deadline
  Rejected --> [*]
  Executed --> [*]
  Expired --> [*]
```

Три ролі: адміністратор керує доступом та приймає рішення; учасник завантажує докази й створює заявки; оракул додає тільки оцінку. У локальній мережі різні акаунти. Виконання — лише фіксація статусу, без реального переказу активів. Оцінка в базисних пунктах (0..10000), версія bytes32, вхідний SHA-256 bytes32. Заглушка повертає 8200, не є справжньою ML-моделлю.

## 4. Перевірка

- У UI завантажити тестовий JSON/текст, створити Pending, натиснути «ML-оракул», «Схвалити», «Виконати».
- Виконати «Перевірити файл» (valid: true), «Імітація підміни» (valid: false). Зміна моделюється лише у копії байтів, оригінальний SQLite не пошкоджується.
- Через npm test перевірити ролі, стан, події, повтори, дедлайни та інтеграцію. test/invariants.js містить детермінований фазинг 32 випадків, три інваріанти: незмінний зв’язок доказу, одноразова оцінка, термінальні стани.
- npm run coverage створює coverage/index.html. Перевірити фактичні відсотки.
- npm run gas записує reports/gas.json, gas.csv, gas.svg. ETH/USD є умовним значенням 3000, змінюється через $env:ETH_USD; це не поточна ринкова ціна. Сценарій не включає одноразове розгортання/налаштування ролей. Дві ізольовані оптимізації: пакування полів, пропуск запису нульового значення нового ключа. Це мікробенчмарки, не порівняння повних версій.
- Після встановлення Python і Slither виконайте `pip install slither-analyzer`, `slither . --json reports/slither.json` (потрібний solc 0.8.24 або налаштований Hardhat). Результати потрібно перевірити вручну; статичний аналіз не є аудитом. CI містить крок аналізу і тести.
- Скріншоти для звіту: консоль тестів, HTML-покриття, звіт Slither, транзакції Sepolia, обидві перевірки SHA-256. Не підставляти вигадані скріншоти або адреси.

## 5. Sepolia

Отримайте RPC URL, окремий тестовий ключ та тестовий ETH (без реальних коштів). Ніколи не додавайте ключ у Git. Для верифікації потрібен API-ключ Etherscan. У PowerShell:
```powershell
$env:SEPOLIA_RPC_URL="https://YOUR_RPC"
$env:DEPLOYER_KEY="YOUR_TEST_PRIVATE_KEY"
$env:ETHERSCAN_API_KEY="YOUR_API_KEY"
npx hardhat run scripts/deploy.js --network sepolia
npx hardhat run scripts/seed.js --network sepolia
npx hardhat run scripts/scenario.js --network sepolia
npm run verify:sepolia
```
Адреси та chainId зберігаються deployments/sepolia.json; додайте фактичні адреси до звіту і README після deployment. У Sepolia конфігурація з одним ключем призначена для демонстрації (одна адреса виступає за три ролі); для реального розмежування задайте також MEMBER_KEY та ORACLE_KEY (разом, різні тестові ключі з тестовим ETH). Oracle initial address = адреса третього signer, якщо він є. Веб-панель працює лише локально. Реальне Sepolia розгортання і верифікація не виконані в архіві без облікових даних.
 
## 6. Безпека

Див. reports/security.md. Не зберігати персональні дані або секрети навіть у SQLite без окремої політики захисту; хеш передбачуваних даних може розкривати інформацію через перебір. Немає грошових операцій. Проєкт навчальний, не підготовлений до експлуатації з активами.

## 7. Структура

contracts/ – три основні контракти і мікробенчмарк; scripts/ – розгортання, заповнення, сценарій, oracle, SQLite, газ, верифікація; public/ – HTML/CSS/JS; test/ – модульні, інтеграційні, негативні, часові тести та інваріанти; reports/ – результати/аналіз; .github/workflows – CI.

## 8. Зафіксовані локальні результати

- 58 успішних тестів (у тому числі 32 входи в одному fuzz-тесті).
- Покриття трьох основних контрактів: рядки 100%, гілки 94,87%; GasComparison виключено як окремий вимірювальний стенд.
- Локальний сценарій завершився у стані Executed (5). Фактичні адреси першого демонстраційного розгортання у reports/deploy-local.txt; вони не є адресами Sepolia.
- SHA-256: оригінал пройшов перевірку, змінена копія — ні. Перевірено SQLite та HTTP API; повний візуальний тест у браузері не проводився.
- Slither: три попередження timestamp, пояснення в security.md. Не вважати результат гарантією безпеки.
- Підсумок газу і графік з фактичного локального запуску у reports/.
- Для додаткових завдань передбачено фазинг з інваріантами та CI; CI-конфігурацію потрібно запустити у власному GitHub-репозиторії.

## 9. Публічні функції, події та помилки

| Контракт / функція | Хто | Результат / подія | Основні помилки |
|---|---|---|---|
| AccessHub.setMember | admin | MemberChanged | Unauthorized, InvalidAddress, NoChange |
| AccessHub.proposeOracle | admin | OracleProposed | Unauthorized, InvalidAddress |
| AccessHub.acceptOracle | nominee | OracleChanged | Unauthorized |
| AccessHub.setPaused | admin | PauseChanged | Unauthorized, NoChange |
| EvidenceRegistry.register | member | EvidenceRegistered | Paused, Unauthorized, InvalidHash, AlreadyRegistered |
| EvidenceRegistry.belongsTo | будь-хто (view) | bool | — |
| ProposalBook.create | member | ProposalCreated | Paused, Unauthorized, InvalidDeadline, InvalidEvidence |
| ProposalBook.get | будь-хто (view) | Proposal | UnknownProposal |
| ProposalBook.recordModel | oracle | ModelRecorded, StateChanged | Paused, Unauthorized, UnknownProposal, InvalidState, DeadlinePassed, InvalidResult |
| ProposalBook.decide | admin | StateChanged | Paused, Unauthorized, UnknownProposal, InvalidState, DeadlinePassed |
| ProposalBook.execute | admin | StateChanged | Paused, Unauthorized, UnknownProposal, InvalidState, DeadlinePassed |
| ProposalBook.expire | будь-хто | StateChanged | Paused, UnknownProposal, InvalidState, NotExpired |

Автоматично створені Solidity getters доступні для читання всім. Газ для них не враховується як транзакція зміни стану.
