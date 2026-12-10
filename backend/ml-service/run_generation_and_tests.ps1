Set-Location "E:\finance companion\backend\ml-service"
$env:PYTHONPATH = "E:\finance companion\backend\ml-service"
$env:MPLCONFIGDIR = "$env:TEMP\matplotlib_test"
& ".\venv\Scripts\python.exe" -m app.data.generate_dataset --users 100 --months 18 --seed 42
& ".\venv\Scripts\pytest.exe" -v

