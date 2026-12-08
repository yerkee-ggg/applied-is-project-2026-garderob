# Ақпараттық жүйе Гардероб
Курс: Қолданбалы ақпараттық жүйелер, 2026. Автор: Мейрам Гулназ, ИС-24А.

![Минимал интерфейс](docs/final/design-preview.png)

## 1. Пәндік сала
Гардероб киім дүкеніндегі тауарды, жеткізушіні және қойма қозғалыстарын есепке алады. Қоймашы тауарды іздейді, баға аралығын таңдайды, жаңа позиция қосады, бағасын өзгертеді және кіріс пен шығысты тіркейді. Қордан артық есептен шығару қабылданбайды. Деректер SQLModel арқылы SQLite-та сақталады.

## 2. Деректер архитектурасы
![ER сызбасы](docs/final/er.png)

Өңделетін бастапқы схема: [er.drawio](docs/final/er.drawio).

- Category → Item: бір санатта бірнеше тауар.
- Supplier → Item: бір жеткізушіде бірнеше тауар.
- Item → Movement: бір тауарға бірнеше қойма операциясы.
- AuditEvent: өзгерту оқиғаларының тұрақты журналы.
- ImportSource: ескі көшірмені қайталап импорттаудан қорғау.

Баға, қор және қозғалысқа CHECK; артикул мен email үшін UNIQUE; сыртқы кілттер қосулы.

## 3. Технологиялар
Python 3.12, FastAPI, Uvicorn, SQLModel/SQLAlchemy, SQLite, Streamlit, Requests; pytest және httpx/TestClient. IDE — VS Code. AI көмекші код дайындау мен тексеруге қолданылды. Docker Compose GitHub Actions (Ubuntu) ортасында тексерілді: build, healthchecks және контейнердегі CRUD сәтті өтті. Осы Windows компьютерінде Docker Desktop орнатылмаған.

## 4. Жергілікті іске қосу
PowerShell-ді осы папкада ашыңыз:

    python -m venv .venv
    .\.venv\Scripts\python.exe -m pip install -r requirements.txt
    .\.venv\Scripts\python.exe -m app.seed
    .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000

Екінші терминалда:

    .\.venv\Scripts\python.exe -m streamlit run app/frontend/ui.py --server.address 127.0.0.1 --server.port 8501 --browser.gatherUsageStats false

Интерфейс: http://127.0.0.1:8501  
Swagger: http://127.0.0.1:8000/docs  
Тоқтату: әр терминалда Ctrl+C. VS Code: Ctrl+Shift+B екі тапсырманы ашады. run.ps1 api, run.ps1 ui, run.ps1 test — балама командалар.

## 5. Docker арқылы іске қосу
Docker Desktop және Linux containers режимі қажет:

    docker compose up --build

Порттар: 8501 — Streamlit, 8000 — API. Контейнер ішіндегі Streamlit http://backend:8000 адресін қолданады. База warehouse_data named volume ішінде қалады.

    docker compose down

down -v volume-ды өшіреді: резервтік көшірмесіз қолданбаңыз. Нақты контейнерлік тексеру: https://github.com/yerkee-ggg/applied-is-project-2026-garderob/actions/runs/47677266527

## 6. Тесттер

    .\.venv\Scripts\python.exe -m pytest

Тесттер жеке уақытша базаларды қолданады; пайдаланушы базасын тазаламайды. API тесттері қосу, іздеу, PATCH, DELETE, 404/409/422, байланыстар, атомарлы қозғалыс, seed және импортты тексереді. Streamlit AppTest UI-ді API-мен байланыстырып тексереді.

## 7. API
GET/POST /items, GET/PATCH/DELETE /items/{id}; GET/POST /categories, /suppliers, /movements; GET /summary, /events; GET /health. Іздеу параметрлері: search, min_price, max_price, category_id, offset, limit.
Жою тарихы бар тауарға шектелген; оны active=false арқылы өшіруге болады. PATCH — тек жіберілген өрістерді өзгертеді; null қабылданбайды. Баға теңгемен.

## 8. Бұрынғы деректерді сақтау
Бұрынғы сайт python server.py арқылы 8765 портында жұмыс істейді. Оның .garderob-data/stock.sqlite3 дерекқоры өзгертілмейді. Жаңа relational база — .garderob-data/relational.sqlite3 (жоба папкасынан бір деңгей жоғары).
Демодеректерді қосар АЛДЫНДА бос базаға көшіру:

    .\.venv\Scripts\python.exe -m app.migrate_legacy ..\.garderob-data\stock.sqlite3

Немесе ескі сайттан экспортталған JSON жолын көрсетіңіз. Тауарлар, санаттар, жеткізушілер және қолда бар тауарға байланысты қозғалыстар көшіріледі; бастапқы қор қайта қосылмайды. Баптаулар, жеке мәзірлер және жойылған тауардың тарихы ескі көшірмеде қалады. Бос емес базаға импорт қабылданбайды. Seed бұрын бар тауарларды ауыстырмайды.

## 9. Git және шектеулер
.gitignore venv, база, пароль мен журнал файлдарын шығармайды. Жергілікті Git репозиторийі дайындалады. Қашықтағы репозиторий: https://github.com/yerkee-ggg/applied-is-project-2026-garderob. main тармағына push орындалды.
Өз репозиторийіңіз болғанда:

    git remote add origin <өз-репозиторийіңіздің-сілтемесі>
    git push -u origin main

Бұрынғы апталардың commit тарихы қолдан жасалмайды. Жеке қорғауды студент өткізеді. Сайтта бір қойма иесінің аккаунты бар. Интернетке жариялау үшін HTTPS және бөлек серверлік баптау қажет.

Қос сервисті бір терминалдан іске қосу: .venv/Scripts/python.exe launch.py немесе Запустить.cmd. Ескі интерфейс үшін python server.py қолданыңыз.

## Тексеру нәтижесі
31 pytest тексеруі сәтті (авторизацияны қоса). Windows жергілікті орындау және Ubuntu CI тексерілді. Docker build/Compose/CRUD — success. https://github.com/yerkee-ggg/applied-is-project-2026-garderob/actions/runs/47677266527

Қазақша Word есебі: [Гардероб есебі](docs/final/Гардероб_есеп.docx). Автор: Мейрам Гулназ, ИС-24А.


## Авторизация
Алғаш ашқанда «Создать аккаунт» бетінен өз логиніңіз бен пароліңізді тіркеңіз. Дайын ортақ пароль жоқ. Логин: 3–40 латын әрпі, цифр, нүкте, дефис не астын сызу; пароль: 8–128 таңба. Кейін «Войти» арқылы кіріңіз; «Выйти» сессияны серверде жояды.
Қойма маршруттары Bearer сессиясымен қорғалған. Пароль PBKDF2-SHA256, 600 000 итерация және кездейсоқ тұзбен сақталады; сессия токенінің де тек SHA-256 хэші базаға түседі. Сессия 8 сағат, UI бетін толық жаңартқанда қайта кіру қажет. 5 қате әрекеттен кейін кіріс 5 минутқа бұғатталады.
Бірінші иеден кейін жаңа аккаунт тіркеу жабылады. Account және AccessSession кестелері бұрынғы қойма деректерін өшірмей қосылады. Тесттердегі парольдер тек оқшауланған уақытша базаға арналған.
Swagger: POST /auth/login → access_token → Authorize. Нақты парольді README, Git немесе чатқа жазбаңыз.
