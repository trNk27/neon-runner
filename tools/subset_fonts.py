"""Subset the open-licensed display fonts to the characters the signs and UI use."""
import re, pathlib
from concurrent.futures import ProcessPoolExecutor
from fontTools import subset
R = pathlib.Path(__file__).resolve().parent.parent
FS = next(p / "node_modules/@fontsource" for p in (R, *R.parents) if (p / "node_modules/@fontsource").exists())
SETS = {"dela": ("dela-gothic-one", "japanese"), "train": ("train-one", "japanese"), "dot": ("dotgothic16", "japanese"),
        "reggae": ("reggae-one", "japanese"), "boku": ("yuji-boku", "japanese"), "tsuki": ("tsukimi-rounded", "japanese"),
        "monoton": ("monoton", "latin"), "dafoe": ("mr-dafoe", "latin"), "zen": ("zen-dots", "latin")}
def run(a):
    out, (pkg, s), text = a
    o = subset.Options(); o.flavor = "woff"; o.layout_features = ["*"]
    f = subset.load_font(str(FS / pkg / f"files/{pkg}-{s}-400-normal.woff"), o)
    z = subset.Subsetter(o); z.populate(text=text); z.subset(f)
    p = R / f"fonts/{out}.woff"; subset.save_font(f, str(p), o)
    return f"{out} {p.stat().st_size//1024} KB"
if __name__ == "__main__":
    t = "".join(p.read_text("utf8") for p in (R / "src").glob("*.js"))
    chars = "".join(sorted(set(re.findall(r"[^\x00-\x7f]", t)) | {chr(c) for c in range(32, 127)}))
    with ProcessPoolExecutor(4) as ex:
        for r in ex.map(run, [(k, v, chars) for k, v in SETS.items()]): print(r)
    (R / "fonts/LICENSES.txt").write_text("Subsets of fonts under the SIL Open Font License 1.1.\n\n" + "\n\n----\n\n".join((FS / v[0] / "LICENSE").read_text("utf8") for v in SETS.values()), "utf8")
