# Private finance chat

The Insights chat runs an instruction model on the computer that hosts the local Finance Companion preview. No API key or paid inference service is required. Provider setup downloads public model weights once. Supabase continues to handle app sign-in.

Express verifies the signed-in session before processing each question. The model receives the question and the last resolved lookup via loopback. It does not receive account balances, transaction rows, access tokens, or the database credential. It returns a bounded intent with a period, an optional subject, and an optional user-entered amount. Express validates the lookup, reads rows scoped to the signed-in user, and calculates answers using integer paise. There is no execution interface for AI-generated SQL or write operations. Conversation history lives in the open view and can be cleared. The model endpoint uses the internal secret and does not log prompts.

## Download and set up on Windows

On the homepage, choose **Download → Download Windows setup**. Save `setup-local-ai.ps1` to a local Finance Companion checkout. From PowerShell in that checkout, run `.\setup-local-ai.ps1`. Use `-InstallOnly` to download the model and dependencies without launching it. The setup script is also in `frontend/public/downloads/`.

The model connects to the Express API running on the same computer. Use one `ML_INTERNAL_SECRET` for both processes. The script reads it from the environment or `.local/ml-token`. If neither exists on the first run, it creates `.local/ml-token`. Start Express with that same value in its environment, or set the value explicitly in both terminals when working with an existing setup.

## Manual setup on Windows

From the E: checkout, using the Python 3.12 environment in the root README:

```powershell
$project = (Get-Location).Path
$env:UV_CACHE_DIR = Join-Path $project '.local/uv-cache'
$env:HF_HOME = Join-Path $project '.local/hf-cache'
$env:HF_HUB_DISABLE_TELEMETRY = '1'
$env:HF_HUB_DISABLE_XET = '1'
uv pip install --python .local/ml-venv/Scripts/python.exe -r backend/ml-service/chat-requirements.txt
& .local/ml-venv/Scripts/python.exe -c "from huggingface_hub import snapshot_download; snapshot_download('keisuke-miyako/Qwen2.5-1.5B-Instruct-onnx-int4', revision='88736c2e1167ab73c7ed9e82d0fe546273c5e03d', local_dir='.local/chat/qwen-onnx', allow_patterns=['*.json','*.onnx','*.data','*.txt','*.jinja'])"
$env:FC_LOCAL_CHAT_MODEL_DIR = Join-Path $project '.local/chat/qwen-onnx'
$env:ML_INTERNAL_SECRET = [IO.File]::ReadAllText((Join-Path $project '.local/ml-token'))
Push-Location backend/ml-service
& ../../.local/ml-venv/Scripts/python.exe -m uvicorn app.private_chat:app --host 127.0.0.1 --port 8089 --no-access-log
```

Use the same token as Express. The local preview creates it at `.local/ml-token`. When running your own Express setup, set the matching `ML_INTERNAL_SECRET` manually. Keep the model endpoint on loopback. The model files take about 1.9 GB. The process uses CPU inference and answers one request at a time.

Try “How much went to groceries this month?” followed by “And last month?”. Other supported lookups include spending, named categories or merchants, income, cash flow, balances, bills, goals, and a purchase scenario. The model can misunderstand phrasing. When it does, name the time period and subject explicitly. Demo mode uses the original local rule-based assistant over fictional records.

To test two authenticated identities and conversational follow-ups against the real running model, set `TEST_LIVE_CHAT=true` and `ML_INTERNAL_SECRET` in the backend test terminal before running `npm.cmd test --prefix backend`. The suite uses an isolated in-memory database with fictional records. It does not need the user's hosted login.

[ONNX Runtime GenAI](https://onnxruntime.ai/docs/genai/) · [Qwen2.5 ONNX INT4 model](https://huggingface.co/keisuke-miyako/Qwen2.5-1.5B-Instruct-onnx-int4/tree/88736c2e1167ab73c7ed9e82d0fe546273c5e03d)
