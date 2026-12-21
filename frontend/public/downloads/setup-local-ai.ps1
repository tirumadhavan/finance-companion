param(
    [string]$ProjectRoot = (Get-Location).Path,
    [switch]$InstallOnly
)

$ErrorActionPreference = 'Stop'
$project = (Resolve-Path -LiteralPath $ProjectRoot).Path
$service = Join-Path $project 'backend/ml-service'
$requirements = Join-Path $service 'chat-requirements.txt'
$baseRequirements = Join-Path $service 'requirements.txt'
if (!(Test-Path -LiteralPath $requirements -PathType Leaf)) {
    throw 'Run this script from a Finance Companion checkout that includes Local AI.'
}

$local = Join-Path $project '.local'
$python = Join-Path $local 'ml-venv/Scripts/python.exe'
$env:TEMP = Join-Path $local 'tmp'
$env:TMP = $env:TEMP
$env:UV_CACHE_DIR = Join-Path $local 'uv-cache'
$env:UV_PYTHON_INSTALL_DIR = Join-Path $local 'python'
$env:HF_HOME = Join-Path $local 'hf-cache'
$env:HF_HUB_DISABLE_TELEMETRY = '1'
$env:HF_HUB_DISABLE_XET = '1'
$env:FC_LOCAL_CHAT_MODEL_DIR = Join-Path $local 'chat/qwen-onnx'
New-Item -ItemType Directory -Force $env:TEMP | Out-Null

if (!(Get-Command uv -ErrorAction SilentlyContinue)) {
    throw 'Install uv, then run this script again. See https://docs.astral.sh/uv/getting-started/installation/'
}

if (!(Test-Path -LiteralPath $python -PathType Leaf)) {
    uv venv (Join-Path $local 'ml-venv') --python 3.12
    if ($LASTEXITCODE -ne 0) { throw 'Could not create the Python 3.12 environment.' }
}

uv pip install --python $python -r $baseRequirements -r $requirements
if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }

$modelDownload = @"
import os
from huggingface_hub import snapshot_download

snapshot_download(
    'keisuke-miyako/Qwen2.5-1.5B-Instruct-onnx-int4',
    revision='88736c2e1167ab73c7ed9e82d0fe546273c5e03d',
    local_dir=os.environ['FC_LOCAL_CHAT_MODEL_DIR'],
    allow_patterns=['*.json', '*.onnx', '*.data', '*.txt', '*.jinja'],
)
"@
$modelDownload | & $python -
if ($LASTEXITCODE -ne 0) { throw 'Model download failed. Rerun the setup to resume.' }

if ($InstallOnly) {
    Write-Host "Local Qwen is installed in $env:FC_LOCAL_CHAT_MODEL_DIR."
    return
}

$tokenFile = Join-Path $local 'ml-token'
if (!$env:ML_INTERNAL_SECRET -and (Test-Path -LiteralPath $tokenFile -PathType Leaf)) {
    $env:ML_INTERNAL_SECRET = [IO.File]::ReadAllText($tokenFile).Trim()
}
if (!$env:ML_INTERNAL_SECRET) {
    $bytes = New-Object byte[] 32
    $generator = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $generator.GetBytes($bytes) } finally { $generator.Dispose() }
    $env:ML_INTERNAL_SECRET = [Convert]::ToBase64String($bytes)
    [IO.File]::WriteAllText($tokenFile, $env:ML_INTERNAL_SECRET)
    Write-Host 'Created .local/ml-token. Use this token for the Express API too, as described in docs/PRIVATE_CHAT.md.'
}

Push-Location $service
try {
    & $python -m uvicorn app.private_chat:app --host 127.0.0.1 --port 8089 --no-access-log
    if ($LASTEXITCODE -ne 0) { throw 'The local AI service stopped with an error.' }
} finally {
    Pop-Location
}
