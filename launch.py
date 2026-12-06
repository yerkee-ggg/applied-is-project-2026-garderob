"""Start both application services from the project's virtual environment."""
import subprocess,sys,time,urllib.request,webbrowser
from pathlib import Path

def ready(url):
    try:
        with urllib.request.urlopen(url,timeout=1) as r:return r.status==200
    except OSError:return False

def main():
    root=Path(__file__).resolve().parent
    if not (root/".venv/Scripts/python.exe").exists():
        raise SystemExit("Create .venv and install requirements.txt first.")
    python=str(root/".venv/Scripts/python.exe")
    processes=[]
    try:
        if not ready("http://127.0.0.1:8000/health"):
            subprocess.run([python,"-m","app.seed"],cwd=root,check=True)
            processes.append(subprocess.Popen([python,"-m","uvicorn","app.main:app","--host","127.0.0.1","--port","8000"],cwd=root))
        if not ready("http://127.0.0.1:8501/_stcore/health"):
            processes.append(subprocess.Popen([python,"-m","streamlit","run","app/frontend/ui.py","--server.address","127.0.0.1","--server.port","8501","--browser.gatherUsageStats","false"],cwd=root))
        for _ in range(100):
            if ready("http://127.0.0.1:8501/_stcore/health"):
                webbrowser.open("http://127.0.0.1:8501")
                break
            if any(p.poll() is not None for p in processes):raise RuntimeError("Service exited. See terminal output.")
            time.sleep(.2)
        else:raise RuntimeError("Services did not become ready.")
        print("UI: http://127.0.0.1:8501 | API: http://127.0.0.1:8000/docs | Stop: Ctrl+C",flush=True)
        while processes:
            if any(p.poll() is not None for p in processes):raise RuntimeError("A service stopped.")
            time.sleep(.5)
    except KeyboardInterrupt:pass
    finally:
        for p in processes:
            p.terminate()
        for p in processes:
            try:p.wait(timeout=5)
            except subprocess.TimeoutExpired:p.kill()
if __name__=="__main__":main()
