# Талаптар аудиті
Салыстырылған файл: ЛАБОРАТОРНАЯ РАБОТинструкцияИС.docx. Онда жеті зертханалық жұмыс бар. Бұрынғы №6 есебі басқа нұсқаулыққа қатысты.

| Жұмыс | Бастапқы жетіспеген бөлік | Қосылған бөлік |
|---|---|---|
| 1 | FastAPI/Streamlit құрылымы, venv, requirements, ER, Git | app/, .venv/, requirements.txt, er.drawio және er.png, .gitignore; жергілікті Git |
| 2 | Нақты байланысты ORM кестелері | models.py, db.py, seed.py; UNIQUE/FK/CHECK |
| 3 | REST API және Swagger | main.py, routers/items.py, Depends(get_session), GET/POST |
| 4 | Серверлік PATCH/DELETE және сүзгілер | ItemUpdate, 404/409/422, search/min_price/max_price |
| 5 | Streamlit → HTTP → API | ui.py; кесте, іздеу, қосу, өңдеу, жою, қозғалыс |
| 6 | Dockerfile және Compose | Екі Dockerfile, compose, .dockerignore; Engine жоқ, build/up тексерілмеген |
| 7 | pytest және TestClient | test_api.py, test_ui.py; нақты нәтижелер evidence/ ішінде |

## Жеке растауды қажет ететін тармақтар
- GitHub public репозиторийі және push: сілтеме/аккаунт берілмеген.
- Docker Desktop және docker compose up --build: компьютерде Docker жоқ.
- VS Code-та Copilot/Codeium кеңейтіміне аккаунтпен кіру: ұсыныс файлы дайын, аккаунт тексерілмеген.
- Студенттің аты-жөні, тобы және жеке қорғау.
- Жеті аптадағы commit тарихын бір күнде қайта жасау мүмкін емес; жалған даталар қойылмайды.
