from pathlib import Path
import os
import secrets

root = Path(__file__).resolve().parents[1]
env = root / ".env"
if env.exists():
    print("Файл .env уже существует.")
else:
    template = (root / ".env.example").read_text(encoding="utf-8")
    for key in ("POSTGRES_PASSWORD", "JWT_SECRET"):
        template = template.replace(f"{key}=\n", f"{key}={secrets.token_hex(32)}\n")
    with os.fdopen(
        os.open(env, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "w", encoding="utf-8"
    ) as file:
        file.write(template)
    print("Файл .env создан.")
