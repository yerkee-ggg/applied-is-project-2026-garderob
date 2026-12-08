import os
from pathlib import Path
import requests
import streamlit as st

BASE_URL=os.getenv("BACKEND_URL","http://127.0.0.1:8000").rstrip("/")
st.set_page_config(page_title="Гардероб",page_icon="G",layout="wide")

def api(method,path,**kwargs):
    try:
        headers=kwargs.pop("headers",{})
        if st.session_state.get("auth_token"):headers["Authorization"]="Bearer "+st.session_state.auth_token
        r=requests.request(method,BASE_URL+path,timeout=10,headers=headers,**kwargs)
        r.raise_for_status()
        return r.json() if r.content else {}
    except requests.HTTPError as e:
        try:detail=e.response.json().get("detail","Ошибка запроса")
        except ValueError:detail="Ошибка сервера"
        if isinstance(detail,list):
            detail="; ".join(str(item.get("msg","Неверные данные")) for item in detail)
        if e.response.status_code==401 and st.session_state.get("auth_token"):
            st.session_state.pop("auth_token",None);st.session_state.pop("auth_user",None)
            st.session_state.flash="Сессия завершена. Войдите снова.";st.rerun()
        st.error(str(detail));return None
    except requests.RequestException:
        st.error("Сервер недоступен. Запустите FastAPI и повторите попытку.");return None

st.markdown("<style>"+Path(__file__).with_name("style.css").read_text(encoding="utf-8-sig")+"</style>",unsafe_allow_html=True)
st.markdown('<div class="brand-row"><div class="brand-mark">G</div><div><div class="brand-name">Гардероб</div><div class="brand-caption">Склад магазина одежды</div></div><div class="brand-note">Всё на своём месте</div></div>',unsafe_allow_html=True)
if "flash" in st.session_state:st.success(st.session_state.pop("flash"))
if not st.session_state.get("auth_token"):
    status=api("GET","/auth/status")
    if status is None:st.stop()
    setup=status["setup_required"]
    st.markdown('<div class="page-heading"><div class="eyebrow">Личный доступ</div><h1>'+("Создать аккаунт" if setup else "Добро пожаловать")+'</h1><p>'+("Зарегистрируйте владельца склада. Другие пользователи не смогут создать аккаунт самостоятельно." if setup else "Войдите, чтобы работать со складом.")+'</p></div>',unsafe_allow_html=True)
    left,form_column,right=st.columns([1,2,1])
    with form_column:
        with st.form("auth",clear_on_submit=True):
            username=st.text_input("Логин",key="login_name",help="От 3 до 40 латинских букв, цифр, точек, дефисов или подчёркиваний")
            password=st.text_input("Пароль",type="password",key="login_password",help="От 8 до 128 символов")
            confirmation=st.text_input("Повторите пароль",type="password",key="login_confirmation") if setup else None
            submitted=st.form_submit_button("Создать аккаунт" if setup else "Войти")
        if submitted:
            if confirmation is not None and confirmation!=password:st.error("Пароли не совпадают")
            else:
                result=api("POST","/auth/register" if setup else "/auth/login",json={"username":username,"password":password})
                if result:
                    st.session_state.auth_token=result["access_token"];st.session_state.auth_user=result["username"];st.rerun()
    st.stop()
user=api("GET","/auth/me")
if user is None:st.stop()
account_col,logout_col=st.columns([6,1])
account_col.caption("Вы вошли как "+user["username"])
if logout_col.button("Выйти",use_container_width=True):
    api("POST","/auth/logout")
    st.session_state.pop("auth_token",None);st.session_state.pop("auth_user",None);st.rerun()
page=st.radio("Раздел",["Обзор","Каталог","Новый товар","Движение товара","Справочники","Журнал"],horizontal=True,label_visibility="collapsed")
headings={
 "Обзор":("Рабочее пространство","Склад под контролем","Главные цифры и товары, которым нужно внимание."),
 "Каталог":("Коллекция","Каталог одежды","Находите нужные позиции и управляйте ассортиментом."),
 "Новый товар":("Ассортимент","Добавить товар","Заполните карточку новой позиции."),
 "Движение товара":("Учёт","Движение товара","Поступления и списания в одном месте."),
 "Справочники":("Организация","Категории и поставщики","Порядок в ассортименте начинается с деталей."),
 "Журнал":("История","Журнал операций","Все изменения склада по порядку.")
}
eyebrow,title,description=headings[page]
st.markdown(f'<div class="page-heading"><div class="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>',unsafe_allow_html=True)
categories=api("GET","/categories")
suppliers=api("GET","/suppliers")
if categories is None or suppliers is None:st.stop()
cat_names={x["id"]:x["name"] for x in categories};sup_names={x["id"]:x["name"] for x in suppliers}
def success(text):
    st.session_state.flash=text;st.rerun()

def item_fields(prefix,current=None):
    p=current or {}
    sku=st.text_input("Артикул",value=p.get("sku","CL-"),key=prefix+"sku")
    name=st.text_input("Название",value=p.get("name",""),key=prefix+"name")
    a,b,c=st.columns(3)
    price=a.number_input("Цена, ₸",min_value=1.0,max_value=10000000.0,value=float(p.get("price",4500)),key=prefix+"price")
    quantity=b.number_input("Остаток",min_value=0,max_value=100000,value=p.get("quantity",0),key=prefix+"qty")
    minimum=c.number_input("Минимальный остаток",min_value=0,max_value=100000,value=p.get("min_stock",5),key=prefix+"minimum")
    cat=st.selectbox("Категория",list(cat_names),format_func=cat_names.get,index=list(cat_names).index(p["category_id"]) if current else 0,key=prefix+"cat")
    supplier=st.selectbox("Поставщик",list(sup_names),format_func=sup_names.get,index=list(sup_names).index(p["supplier_id"]) if current else 0,key=prefix+"supplier")
    size=st.text_input("Размер",value=p.get("size","M"),key=prefix+"size")
    color=st.text_input("Цвет",value=p.get("color","Белый"),key=prefix+"color")
    location=st.text_input("Ячейка",value=p.get("location","A-1"),key=prefix+"location")
    description=st.text_area("Описание",value=p.get("description",""),key=prefix+"description")
    active=st.checkbox("Активный товар",value=p.get("active",True),key=prefix+"active")
    return dict(sku=sku,name=name,price=price,quantity=quantity,min_stock=minimum,category_id=cat,supplier_id=supplier,size=size,color=color,location=location,description=description,active=active)

if page=="Обзор":
    data=api("GET","/summary")
    if data:
        cols=st.columns(4)
        for col,label,key in zip(cols,["Товаров","Единиц","Стоимость, ₸","Нужно пополнить"],["positions","units","value","low_stock"]):col.metric(label,f'{data[key]:,.0f}'.replace(',',' '))
        overview_items=api("GET","/items",params={"limit":1000}) or []
        left,right=st.columns([2,1],gap="large")
        with left:
            st.subheader("Пора пополнить")
            low_items=[p for p in overview_items if p["quantity"]<=p["min_stock"]]
            if low_items:
                st.dataframe([{"Товар":p["name"],"Артикул":p["sku"],"Остаток":p["quantity"],"Минимум":p["min_stock"]} for p in low_items[:6]],hide_index=True,use_container_width=True)
            else:st.success("Запасов достаточно. Все позиции выше минимального остатка.")
        with right:
            st.subheader("Ассортимент")
            st.dataframe([{"Категория":name,"Позиций":sum(p["category_id"]==cid for p in overview_items)} for cid,name in cat_names.items()],hide_index=True,use_container_width=True)
        st.caption("Оперативный обзор первых 1 000 позиций каталога.")
elif page=="Каталог":
    search=st.text_input("Поиск по названию или артикулу")
    with st.expander("Фильтры и страницы"):
        a,b,c=st.columns(3)
        low=a.number_input("Цена от",min_value=0.0,value=0.0)
        high=b.number_input("Цена до",min_value=0.0,value=10000000.0)
        cat=c.selectbox("Категория", [None]+list(cat_names),format_func=lambda v:cat_names.get(v,"Все"))
        page_number=st.number_input("Страница",min_value=1,value=1,step=1)
    offset=(page_number-1)*100
    params=dict(search=search,min_price=low,max_price=high,offset=offset,limit=100)
    if cat is not None:params["category_id"]=cat
    items=api("GET","/items",params=params)
    if items is not None:
        st.dataframe([{"Артикул":p["sku"],"Название":p["name"],"Категория":cat_names[p["category_id"]],"Поставщик":sup_names[p["supplier_id"]],"Размер":p["size"],"Цвет":p["color"],"Цена, ₸":p["price"],"Остаток":p["quantity"],"Минимум":p["min_stock"],"Активен":p["active"]} for p in items],hide_index=True,use_container_width=True)
        st.caption(f"{len(items)} позиций на странице · страница {page_number}")
        if items:
            selected=st.selectbox("Выберите товар для изменения",items,format_func=lambda p:f'{p["sku"]} · {p["name"]}')
            with st.expander("Редактировать товар"):
                with st.form("edit"):
                    values=item_fields("edit",selected)
                    if st.form_submit_button("Сохранить изменения"):
                        if api("PATCH",f'/items/{selected["id"]}',json=values) is not None:success("Товар изменён")
            with st.expander("Удаление товара"):
                confirm=st.checkbox("Подтверждаю удаление выбранного товара")
                if st.button("Удалить товар",disabled=not confirm):
                    if api("DELETE",f'/items/{selected["id"]}') is not None:success("Товар удалён")
elif page=="Новый товар":
    if not categories or not suppliers:st.info("Сначала добавьте категорию и поставщика в справочниках.")
    else:
        with st.form("create"):
            values=item_fields("create")
            if st.form_submit_button("Сохранить товар"):
                if api("POST","/items",json=values) is not None:success("Товар добавлен")
elif page=="Движение товара":
    items=api("GET","/items",params={"limit":1000}) or []
    if items:
        with st.form("movement"):
            item=st.selectbox("Товар",items,format_func=lambda p:f'{p["sku"]} · остаток {p["quantity"]}')
            kind=st.selectbox("Операция",["receipt","issue"],format_func=lambda x:"Поступление" if x=="receipt" else "Списание")
            quantity=st.number_input("Количество",min_value=1,max_value=100000,value=1)
            note=st.text_input("Основание операции")
            if st.form_submit_button("Провести операцию"):
                if api("POST","/movements",json=dict(item_id=item["id"],kind=kind,quantity=quantity,note=note)) is not None:success("Операция проведена")
    st.dataframe(api("GET","/movements") or [],hide_index=True,use_container_width=True)
elif page=="Справочники":
    st.subheader("Категории");st.dataframe(categories,hide_index=True)
    with st.form("category"):
        name=st.text_input("Новая категория")
        if st.form_submit_button("Добавить категорию"):
            if api("POST","/categories",json={"name":name}) is not None:success("Категория добавлена")
    st.subheader("Поставщики");st.dataframe(suppliers,hide_index=True,use_container_width=True)
    with st.form("supplier"):
        name=st.text_input("Компания");email=st.text_input("Email");phone=st.text_input("Телефон");city=st.text_input("Город")
        if st.form_submit_button("Добавить поставщика"):
            if api("POST","/suppliers",json=dict(name=name,email=email,phone=phone,city=city)) is not None:success("Поставщик добавлен")
else:st.dataframe(api("GET","/events") or [],hide_index=True,use_container_width=True)

st.markdown('<div class="workspace-footer"><span>Гардероб</span><span>Пространство для порядка</span></div>',unsafe_allow_html=True)
