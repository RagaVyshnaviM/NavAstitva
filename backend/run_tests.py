import sys
import os
import pytest

# Ensure root directory is on sys.path
root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if root_dir not in sys.path:
    sys.path.insert(0, root_dir)

if __name__ == "__main__":
    exit_code = pytest.main(["-v", "backend/tests/test_backend.py"])
    sys.exit(exit_code)
