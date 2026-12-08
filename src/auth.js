import {esc} from './utils.js';

async function request(path, data) {
  const response=await fetch('/api/auth/'+path,{method:data?'POST':'GET',headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined,credentials:'same-origin',cache:'no-store'});
  const body=await response.json();
  if(!response.ok)throw new Error(body.error||'Не удалось выполнить вход');
  return body;
}

async function start() {
  const status=await request('status');
  try {
    if(!status.setup_required) {
      const user=await request('me');
      window.garderobUser=user.username;
      await import('./app.js');
      return;
    }
  } catch(error) { /* No active session: show the sign-in form. */ }
  const setup=status.setup_required;
  document.querySelector('#app').innerHTML=`<header class="topbar"><div class="topbar-inner"><a class="brand" href="#"><span>G</span><div>Гардероб<small>СКЛАД МАГАЗИНА ОДЕЖДЫ</small></div></a></div></header><main class="auth-shell"><section class="panel"><h2>${setup?'Создать аккаунт владельца':'Вход в аккаунт'}</h2><p>${setup?'Придумайте логин и пароль для доступа к своему складу.':'Введите логин и пароль для доступа к складу.'}</p><form id="auth-form"><label for="login-name">Логин</label><input id="login-name" name="username" autocomplete="username" required minlength="3" maxlength="40" pattern="[a-zA-Z0-9_.-]+"><label for="login-password">Пароль</label><input id="login-password" name="password" type="password" autocomplete="${setup?'new-password':'current-password'}" required minlength="8" maxlength="128">${setup?'<label for="login-confirm">Повторите пароль</label><input id="login-confirm" name="confirm" type="password" autocomplete="new-password" required minlength="8" maxlength="128">':''}<p id="auth-error" class="error" role="alert"></p><button type="submit" class="primary">${setup?'Создать аккаунт':'Войти'}</button></form></section></main>`;
  document.querySelector('#auth-form').addEventListener('submit',async e=>{
    e.preventDefault();const form=e.target, button=form.querySelector('button'), error=document.querySelector('#auth-error');
    error.textContent='';
    if(setup&&form.elements.password.value!==form.elements.confirm.value){error.textContent='Пароли не совпадают';return;}
    button.disabled=true;
    try {await request(setup?'register':'login',{username:form.elements.username.value,password:form.elements.password.value});location.reload();}
    catch(reason){error.textContent=reason.message;button.disabled=false;}
  });
}

window.addEventListener('garderob-auth-required',()=>location.reload());
document.addEventListener('click',async e=>{
  if(!e.target.closest('[data-action="logout"]'))return;
  try {await request('logout',{});location.reload();}
  catch(error){alert(error.message);}
});
start().catch(error=>{document.querySelector('#app').innerHTML=`<main class="auth-shell"><section class="panel"><h2>Не удалось подключиться к серверу</h2><p>${esc(error.message)}</p><p>Запустите сайт командой python server.py и обновите страницу.</p></section></main>`;});
