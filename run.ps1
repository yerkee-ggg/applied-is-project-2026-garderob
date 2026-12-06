param([ValidateSet("api","ui","test","seed","setup")][string]$Mode="api")
Set-Location $PSScriptRoot
if ($Mode -eq "setup") {
  python -m venv .venv
  & .\.venv\Scripts\python.exe -m pip install -r requirements.txt
  exit $LASTEXITCODE
}
$python = Join-Path $PSScriptRoot ".venv\Scripts\python.exe"
if (-not (Test-Path $python)) { throw "Сначала выполните: powershell -File run.ps1 setup" }
switch ($Mode) {
  "api" { & $python -m app.seed; if ($LASTEXITCODE) {exit $LASTEXITCODE}; & $python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 }
  "ui" { & $python -m streamlit run app/frontend/ui.py --server.address 127.0.0.1 --server.port 8501 --browser.gatherUsageStats false }
  "test" { & $python -m pytest }
  "seed" { & $python -m app.seed }
}
