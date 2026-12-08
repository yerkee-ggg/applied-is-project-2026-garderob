import unittest,tempfile,threading,json,urllib.request,urllib.error,http.cookiejar
from pathlib import Path
from http.server import ThreadingHTTPServer
from functools import partial
from stock_database import StockHandler,initialize

class AuthTests(unittest.TestCase):
 def test_owner_session_and_protected_stock(self):
  with tempfile.TemporaryDirectory() as folder:
   server=ThreadingHTTPServer(('127.0.0.1',0),partial(StockHandler,directory=folder))
   server.database_path=Path(folder)/'test.sqlite3';initialize(server.database_path)
   threading.Thread(target=server.serve_forever,daemon=True).start()
   url=f'http://127.0.0.1:{server.server_port}'
   client=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
   def req(path,data=None):
    request=urllib.request.Request(url+path,data=json.dumps(data).encode() if data is not None else None,headers={'Content-Type':'application/json'})
    try:
     with client.open(request) as r:return r.status,json.load(r)
    except urllib.error.HTTPError as e:return e.code,json.load(e)
   try:
    self.assertEqual(req('/api/stock')[0],401)
    self.assertTrue(req('/api/auth/status')[1]['setup_required'])
    self.assertEqual(req('/api/auth/register',{'username':'testowner','password':'test-password-123'})[0],200)
    self.assertEqual(req('/api/stock')[0],200)
    self.assertEqual(req('/api/auth/register',{'username':'another','password':'test-password-123'})[0],409)
    self.assertEqual(req('/api/auth/logout',{})[0],200)
    self.assertEqual(req('/api/stock')[0],401)
    self.assertEqual(req('/api/auth/login',{'username':'testowner','password':'incorrect-pass'})[0],401)
    self.assertEqual(req('/api/auth/login',{'username':'testowner','password':'test-password-123'})[0],200)
   finally:server.shutdown();server.server_close()
