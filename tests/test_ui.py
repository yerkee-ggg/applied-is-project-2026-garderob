"""Streamlit form flow against an isolated FastAPI TestClient."""
from pathlib import Path
from streamlit.testing.v1 import AppTest
from test_api import client,anonymous_client

def test_streamlit_create_search_edit_delete(client,monkeypatch):
    import requests
    monkeypatch.setattr(requests,"request",lambda method,url,**kw:client.request(method,url.split(":8000")[-1],**{k:v for k,v in kw.items() if k!="timeout"}))
    app=AppTest.from_file(str(Path(__file__).parents[1]/"app/frontend/ui.py")).run(timeout=20)
    assert not app.exception
    app.text_input(key="login_name").set_value("testowner")
    app.text_input(key="login_password").set_value("TestPassword123!")
    app.button[0].click().run(timeout=20)
    assert not app.exception
    app.radio[0].set_value("Новый товар").run()
    app.text_input(key="createsku").set_value("CL-UI001")
    app.text_input(key="createname").set_value("Товар UI")
    next(b for b in app.button if b.label=="Сохранить товар").click().run(timeout=20)
    assert not app.exception and app.success
    app.radio[0].set_value("Каталог").run(timeout=20)
    assert not app.exception
    assert len(app.dataframe[0].value)==1
    app.text_input[0].set_value("Нет такого").run(timeout=20)
    assert len(app.dataframe[0].value)==0
    app.text_input[0].set_value("Товар UI").run(timeout=20)
    app.number_input(key="editprice").set_value(12000.0)
    next(b for b in app.button if b.label=="Сохранить изменения").click().run(timeout=20)
    assert client.get("/items").json()[0]["price"]==12000
    # Deleting requires explicit checkbox confirmation.
    app.checkbox[-1].set_value(True).run()
    app.button[-1].click().run(timeout=20)
    assert client.get("/items").json()==[]
    assert not app.exception
