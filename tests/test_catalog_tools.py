from test_api import client,anonymous_client,create

def test_server_sort_pagination_and_stock(client):
    create(client,sku="CL-SORT001",name="Товар А",price=1000,quantity=0)
    create(client,sku="CL-SORT002",name="Товар Б",price=5000,quantity=2)
    create(client,sku="CL-SORT003",name="Товар В",price=9000,quantity=10)
    rows=client.get("/items",params={"sort_by":"price","direction":"desc","offset":1,"limit":1}).json()
    assert rows[0]["sku"]=="CL-SORT002"
    assert len(client.get("/items?stock=out").json())==1
    assert len(client.get("/items?stock=low").json())==2
    assert len(client.get("/items?stock=in").json())==2
    assert client.get("/items?sort_by=price%3BDROP%20TABLE%20item").status_code==422

def test_filter_preferences_survive_new_login(client):
    prefs={"search":"Футболка","min_price":100,"max_price":20000,"category_id":1,"stock":"low","sort_by":"price","direction":"desc"}
    assert client.put("/preferences/catalog",json=prefs).status_code==200
    assert client.post("/auth/logout").status_code==204
    client.headers.clear()
    assert client.get("/preferences/catalog").status_code==401
    auth=client.post("/auth/login",json={"username":"testowner","password":"TestPassword123!"}).json()
    client.headers["Authorization"]="Bearer "+auth["access_token"]
    assert client.get("/preferences/catalog").json()==prefs

def test_invalid_preferences_do_not_replace_saved(client):
    before=client.get("/preferences/catalog").json()
    assert client.put("/preferences/catalog",json={"min_price":500,"max_price":1}).status_code==422
    assert client.put("/preferences/catalog",json={"category_id":999}).status_code==422
    assert client.put("/preferences/catalog",json={"sort_by":"bad"}).status_code==422
    assert client.get("/preferences/catalog").json()==before

def test_print_and_csv_are_safe():
    from app.frontend.reports import csv_report,print_report
    rows=[{"Название":"<script>alert(1)</script>","Артикул":"=HYPERLINK(test)","Цена":9000}]
    html=print_report(rows,"<img src=x>")
    assert "window.print()" in html and "<script>" not in html and "<img src=x>" not in html
    assert "&lt;script&gt;" in html and "&lt;img src=x&gt;" in html
    assert "'=HYPERLINK(test)" in csv_report(rows).decode("utf-8-sig")
