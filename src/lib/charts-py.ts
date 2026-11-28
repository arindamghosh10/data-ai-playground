/**
 * Python that turns open matplotlib figures into base64 PNGs and closes them. Shared by the browser
 * worker and the tests (which run it with the same matplotlib version natively).
 * Evaluates to a JSON string: a list of base64 PNGs.
 */
export const COLLECT_CHARTS_PY = `
import sys, json
_imgs = []
if "matplotlib.pyplot" in sys.modules:
    import io, base64
    import matplotlib.pyplot as _plt
    for _n in _plt.get_fignums():
        _buf = io.BytesIO()
        _plt.figure(_n).savefig(_buf, format="png", dpi=110, bbox_inches="tight")
        _imgs.append(base64.b64encode(_buf.getvalue()).decode())
    _plt.close("all")
json.dumps(_imgs)`;
