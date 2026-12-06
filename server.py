"""Локальный сервер учебного приложения без сторонних зависимостей."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from functools import partial
import webbrowser
import sys
import argparse
from stock_database import StockHandler, initialize

if __name__ == '__main__':
    root = Path(__file__).resolve().parent
    parser = argparse.ArgumentParser(description='Локальный сервер сайта «Гардероб»')
    parser.add_argument('port', nargs='?', type=int, default=8765)
    parser.add_argument('--no-browser', action='store_true')
    parser.add_argument('--database', type=Path, default=root.parent / '.garderob-data' / 'stock.sqlite3')
    args = parser.parse_args()
    port = args.port
    url = f'http://127.0.0.1:{port}'
    try:
        server = ThreadingHTTPServer(('127.0.0.1', port), partial(StockHandler, directory=str(root)))
    except OSError as error:
        print(f'Не удалось запустить сервер на порту {port}: {error}\nПопробуйте: python server.py {port + 1}', file=sys.stderr)
        sys.exit(1)
    server.database_path = args.database.resolve()
    if server.database_path.is_relative_to(root):
        parser.error('Place the database outside the public project directory')
    initialize(server.database_path)
    print(f'SQLite: {server.database_path}', flush=True)
    print(f'Гардероб: {url}\nОстановка: Ctrl+C', flush=True)
    if not args.no_browser:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()

