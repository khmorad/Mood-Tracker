"""Where Vercel starts the backend.

Vercel only sees this folder, while the code imports it as the "backend"
package, so register that name first. Locally use: python -m backend.start
"""
import sys
from pathlib import Path
from types import ModuleType

package = ModuleType("backend")
package.__path__ = [str(Path(__file__).resolve().parent)]
sys.modules.setdefault("backend", package)

from backend.main import app  # noqa: E402, F401
