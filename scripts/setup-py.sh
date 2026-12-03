#!/usr/bin/env bash
# Creates .venv-py with the same pandas/NumPy versions that Pyodide ships, so unit tests can
# check every pandas example's output. Run once: npm run setup:py
set -euo pipefail
cd "$(dirname "$0")/.."
VERSIONS=$(node -e 'const l=require("./node_modules/pyodide/pyodide-lock.json").packages; console.log(`numpy==${l.numpy.version} pandas==${l.pandas.version} matplotlib==${l.matplotlib.version} scipy==${l.scipy.version} scikit-learn==${l["scikit-learn"].version}`)')
# Not in Pyodide's own set: seaborn is installed in the browser from a wheel the site serves; Plotly is taught with code + an in-page chart.
EXTRA="seaborn==0.13.2 plotly==7.1.0"
python3 -m venv .venv-py
.venv-py/bin/pip install --quiet --disable-pip-version-check $VERSIONS $EXTRA
.venv-py/bin/python -c "import pandas, numpy, matplotlib, scipy, sklearn, seaborn, plotly; print('pandas', pandas.__version__, '· numpy', numpy.__version__, '· matplotlib', matplotlib.__version__, '· scipy', scipy.__version__, '· scikit-learn', sklearn.__version__, '· seaborn', seaborn.__version__, '· plotly', plotly.__version__)"
