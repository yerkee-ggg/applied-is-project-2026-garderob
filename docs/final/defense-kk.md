# Өз бетімен қорғауға дайындалу
1. VS Code-та app/database/models.py ашып, Category → Item, Supplier → Item, Item → Movement байланыстарын көрсетіңіз.
2. python -m app.inspect_db: кестелердің нақты санын және FK көрсетеді.
3. python -m uvicorn app.main:app --port 8000; бөлек терминалда Streamlit.
4. Swagger /docs: GET /items — 200; POST /items — 201.
5. PATCH арқылы тек бағаны өзгертіп, басқа өрістер өзгермегенін көрсетіңіз.
6. DELETE; сол id-ға PATCH жібергенде 404.
7. Қордан артық шығыс жасағанда 409; қор мен журналда жаңа операция болмауын тексеріңіз.
8. pytest: жеке база қолданылатынын түсіндіріңіз.
9. Docker орнатылған компьютерде docker compose up --build. Frontend ішіндегі backend атының Compose DNS екенін түсіндіріңіз.
10. GitHub сілтемесі мен өз аты-жөніңізді README-ге енгізіп, remote-қа жіберіңіз. Бұл файлдар орындалған қорғанысты алмастырмайды.
