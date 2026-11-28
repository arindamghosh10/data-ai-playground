#!/usr/bin/env bash
# Creates .venv-py with the same pandas/NumPy versions that Pyodide ships, so unit tests can
# check every pandas example's output. Run once: npm run setup:py
set -euo pipefail
cd "$(dirname "$0")/.."
VERSIONS=$(node -e 'const l=require("./node_modules/pyodide/pyodide-lock.json").packages; console.log(`numpy==${l.numpy.version} pandas==${l.pandas.version}`)')
python3 -m venv .venv-py
.venv-py/bin/pip install --quiet --disable-pip-version-check $VERSIONS
.venv-py/bin/python -c "import pandas, numpy; print('pandas', pandas.__version__, '· numpy', numpy.__version__)"
