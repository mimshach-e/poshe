import os
import subprocess
from pathlib import Path

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'poshe_api.settings')

# Collect static files on cold start in serverless environments if missing.
if os.environ.get('VERCEL'):
    static_root = Path(__file__).resolve().parent.parent / 'staticfiles'
    marker = static_root / '.collected'
    if not marker.exists():
        try:
            subprocess.run(
                ['python', 'manage.py', 'collectstatic', '--noinput'],
                cwd=Path(__file__).resolve().parent.parent,
                check=False,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            static_root.mkdir(parents=True, exist_ok=True)
            marker.write_text('ok')
        except Exception:
            pass

from django.core.wsgi import get_wsgi_application  # noqa: E402

app = get_wsgi_application()
