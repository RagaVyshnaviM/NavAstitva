import sys
sys.path.insert(0, '.')
from backend.app.main import app
print(f"FastAPI app loaded cleanly! Total routes: {len(app.routes)}")
for r in app.routes:
    if hasattr(r, 'path') and ('dispute' in r.path or 'rating' in r.path or 'trust' in r.path or 'anomal' in r.path):
        print(f"  {getattr(r, 'methods', '')} -> {r.path}")
