#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""verify.py — ClawHunt #16699 交付包自检 (structure / run / align / locate / sources / all)

用法:
  python verify.py --structure   # 目录与格式
  python verify.py --run         # 三个 tag: git archive -> node tools/smoke.js + tests
  python verify.py --align       # 轨迹三要素时间对齐 (state / input / video / result)
  python verify.py --locate      # 评审条目可定位 (version / scene / frame / evidence)
  python verify.py --sources     # 来源登记 + 授权 / 链接卫生
  python verify.py --all         # 以上全部
"""
import argparse, hashlib, io, json, os, re, shutil, subprocess, sys, tarfile, tempfile

ROOT = os.path.dirname(os.path.abspath(__file__))
TAGS = ["v0.1", "v0.2", "v0.3"]
SCENES = ["hall", "forge", "sink", "throne"]
FPS = 30
TICK = 60


class Ck:
    def __init__(self, name):
        self.name = name
        self.n = 0
        self.ok = 0
        self.fails = []

    def check(self, label, cond, detail=""):
        self.n += 1
        if cond:
            self.ok += 1
        else:
            self.fails.append(label + ("  " + detail if detail else ""))

    def report(self):
        print("== %s checks: %d" % (self.name, self.n))
        if self.fails:
            for f in self.fails[:60]:
                print("  FAIL " + f)
        print("VERIFY %s: %d checks, %d passed, %d failed" % (
            "PASS" if not self.fails else "FAIL", self.n, self.ok, len(self.fails)))
        return len(self.fails) == 0


def p(*a):
    return os.path.join(ROOT, *a)


def rj(path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def load_index():
    return rj(p("traces", "index.json"))


# ---------------------------------------------------------------- structure
def do_structure(ck):
    top_files = ["README.md", "ACCEPTANCE_MATRIX.md", "SOURCES.md", "LICENSE", "AVAILABILITY.md",
                 "CHANGELOG.md", "verify.py", "docs/format_spec.md", "docs/compliance.md",
                 "versions/VERSIONS.json", "reviews/reviews.jsonl", "reviews/README.md", "traces/index.json"]
    for f in top_files:
        ck.check("exists " + f, os.path.isfile(p(*f.split("/"))))
    for f in ["project/package.json", "project/tsconfig.json", "project/index.html", "project/record.html",
              "project/src/core/sim.ts", "project/src/core/trace.ts", "project/src/core/version.ts",
              "project/src/render/render.ts", "project/src/game/boot.ts", "project/dist/game.js",
              "project/tools/smoke.js", "project/tools/make_trace.js", "project/tools/serve.js",
              "project/tools/gen_assets.mjs", "project/tests/run_tests.js", "project/design/gdd.md",
              "project/assets/palette.json", "project/assets/sprites.json"]:
        ck.check("exists " + f, os.path.isfile(p(*f.split("/"))))
    # JSON 可解析
    for f in ["trace/index.json".replace("trace", "traces"), "versions/VERSIONS.json",
              "project/package.json", "project/tsconfig.json", "project/assets/palette.json",
              "project/assets/sprites.json"]:
        try:
            rj(p(*f.split("/")))
            ck.check("json " + f, True)
        except Exception as e:
            ck.check("json " + f, False, str(e)[:80])
    # index
    idx = load_index()
    traces = idx.get("traces", [])
    ck.check("index has 14 traces", len(traces) == 14, "n=%d" % len(traces))
    ids = sorted(t["id"] for t in traces)
    expect_ids = sorted("%s__%s" % (t, s) for t in TAGS for s in SCENES)
    ck.check("index has 12 combo traces", all(x in ids for x in expect_ids))
    ck.check("index has extras fullrun+defeat", "v0.3__fullrun" in ids and "v0.3__throne_defeat" in ids)
    ck.check("index total_frames == 3033", idx.get("total_frames") == 3033, str(idx.get("total_frames")))
    for e in traces:
        d = e["id"]
        for fn in ["video.mp4", "state.jsonl", "input.json", "result.json"]:
            ck.check("file " + d + "/" + fn, os.path.isfile(p("traces", d, fn)))
        ck.check("keyframes>=3 " + d, len(e.get("keyframes", [])) >= 3, str(len(e.get("keyframes", []))))
        for kf in e.get("keyframes", []):
            ck.check("keyframe exists " + kf, os.path.isfile(p(*kf.split("/"))))
        for key, f in e.get("files", {}).items():
            fp = p(*f["path"].split("/"))
            if os.path.isfile(fp):
                ck.check("bytes " + f["path"], os.path.getsize(fp) == f["bytes"])
                ck.check("sha256 " + f["path"], sha256(fp) == f["sha256"])
            else:
                ck.check("file exists (index) " + f["path"], False)
    # reviews
    rv = [json.loads(l) for l in open(p("reviews", "reviews.jsonl"), encoding="utf-8") if l.strip()]
    ck.check("reviews >= 12", len(rv) >= 12, "n=%d" % len(rv))
    need = ["id", "kind", "version", "scene_id", "frame", "t_ms", "severity", "title", "body", "steps", "expected", "actual", "evidence"]
    for r in rv:
        missing = [k for k in need if k not in r]
        ck.check("review fields " + r.get("id", "?"), not missing, str(missing))
        if "evidence" in r:
            ck.check("review evidence " + r["id"], os.path.isfile(p(*r["evidence"].split("/"))), r["evidence"])
    for i in ["ISSUE-01.md", "ISSUE-02.md", "ISSUE-03.md"]:
        ck.check("exists reviews/issues/" + i, os.path.isfile(p("reviews", "issues", i)))
    # versions
    v = rj(p("versions", "VERSIONS.json"))
    vt = [x["tag"] for x in v.get("versions", [])]
    ck.check("versions == 3 tags", vt == TAGS, str(vt))
    return ck.report()


# ---------------------------------------------------------------- run (tags)
def do_run(ck):
    node = shutil.which("node")
    ck.check("node in PATH", bool(node), str(node))
    git = shutil.which("git")
    ck.check("git in PATH", bool(git), str(git))
    ck.check("is git repo (.git)", os.path.isdir(p(".git")))
    if not node or not git or not os.path.isdir(p(".git")):
        return ck.report()
    for tag in TAGS:
        tmp = tempfile.mkdtemp(prefix="ac_verify_")
        try:
            tar_bytes = subprocess.check_output(["git", "-C", ROOT, "archive", "--format=tar", tag])
            with tarfile.open(fileobj=io.BytesIO(tar_bytes)) as tf:
                try:
                    tf.extractall(tmp, filter="data")
                except TypeError:
                    tf.extractall(tmp)
            proj = os.path.join(tmp, "project")
            ck.check("archive %s has project/" % tag, os.path.isdir(proj))
            # 版本号
            vt = open(os.path.join(proj, "src", "core", "version.ts"), encoding="utf-8").read()
            want = {"v0.1": "0.1.0", "v0.2": "0.2.0", "v0.3": "0.3.0"}[tag]
            ck.check("archive %s version.ts == %s" % (tag, want), ('"%s"' % want) in vt)
            # smoke
            r = subprocess.run([node, os.path.join(proj, "tools", "smoke.js"), "hall", "150"],
                               cwd=proj, capture_output=True, text=True, timeout=300)
            out = (r.stdout or "") + (r.stderr or "")
            ck.check("smoke %s exit 0" % tag, r.returncode == 0, out[-200:])
            ck.check("smoke %s SMOKE PASS" % tag, "SMOKE PASS" in out)
            ck.check("smoke %s first_frame_render" % tag, "first_frame_render" in out)
            ck.check("smoke %s fails==0" % tag, "failed=0" in out)
            # tests
            r2 = subprocess.run([node, os.path.join(proj, "tests", "run_tests.js")],
                                cwd=proj, capture_output=True, text=True, timeout=300)
            out2 = (r2.stdout or "") + (r2.stderr or "")
            ck.check("tests %s exit 0" % tag, r2.returncode == 0, out2[-200:])
            ck.check("tests %s 22 passed" % tag, "22 passed, 0 failed" in out2, out2[-120:])
        except Exception as e:
            ck.check("run %s no exception" % tag, False, str(e)[:120])
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
    return ck.report()


# ---------------------------------------------------------------- align
def ffprobe_meta(path):
    fp = shutil.which("ffprobe") or r"C:\Users\wysm\ChatboxTools\bin\ffprobe.exe"
    if not os.path.isfile(fp) and not shutil.which("ffprobe"):
        return None
    try:
        out = subprocess.check_output([fp, "-v", "error", "-select_streams", "v:0", "-show_entries",
                                       "stream=nb_frames,width,height,r_frame_rate", "-of", "json", path],
                                      text=True, timeout=60)
        st = json.loads(out)["streams"][0]
        return st
    except Exception:
        return None


def do_align(ck):
    idx = load_index()
    any_probe = False
    for e in idx["traces"]:
        d = e["id"]
        td = p("traces", d)
        states = [json.loads(l) for l in open(os.path.join(td, "state.jsonl"), encoding="utf-8") if l.strip()]
        inp = rj(os.path.join(td, "input.json"))
        res = rj(os.path.join(td, "result.json"))
        n = e["frames"]
        ck.check("frames index==lines " + d, len(states) == n, "%d vs %d" % (len(states), n))
        ck.check("frames result==index " + d, res["frames"] == n)
        # frame 连续 + t_ms 公式 + meta 一致
        ok_f = True; ok_t = True; ok_m = True
        is_full = e.get("kind") == "fullrun"
        for i, s in enumerate(states):
            if s.get("frame") != i: ok_f = False
            if s.get("t_ms") != round(i * 1000 / FPS): ok_t = False
            if is_full:
                if s.get("tag") != e["tag"] or s.get("scene_id") not in SCENES: ok_m = False
            elif s.get("scene_id") != e["scene_id"] or s.get("tag") != e["tag"]:
                ok_m = False
        ck.check("frame contiguous " + d, ok_f)
        ck.check("t_ms == round(frame*1000/30) " + d, ok_t)
        ck.check("state meta (scene/tag) " + d, ok_m)
        if is_full:
            order = [s.get("scene_id") for s in states]
            seq = []
            for x in order:
                if not seq or seq[-1] != x: seq.append(x)
            ck.check("fullrun scene sequence hall>forge>sink>throne", seq == SCENES, str(seq))
            ck.check("fullrun scene_index 1..4", [s.get("scene_index") for s in states] == sorted(s.get("scene_index") for s in states))
            ck.check("fullrun result scene sum frames", sum(x["frames"] for x in e.get("scenes", [])) == n)
        # input
        ck.check("input fps/tick " + d, inp.get("fps") == FPS and inp.get("tick_hz") == TICK)
        ck.check("per_frame_keys len " + d, len(inp.get("per_frame_keys", [])) == n)
        ev = inp.get("events", [])
        ok_ev = all(0 <= x["frame"] < n and 0 <= x["tick"] and x["t_ms"] == round(x["tick"] * 1000 / TICK) for x in ev)
        ck.check("events in range & t_ms " + d, ok_ev, "n=%d" % len(ev))
        ck.check("events tick monotonic " + d, all(ev[i]["tick"] <= ev[i + 1]["tick"] for i in range(len(ev) - 1)))
        # result
        ck.check("result outcome == last phase " + d, res["outcome"] == states[-1]["phase"])
        if is_full:
            ck.check("fullrun kills == sum scene kills " + d, res["kills"] == sum(x["kills"] for x in res.get("scenes", [])))
        else:
            ck.check("result kills == last kills " + d, res["kills"] == states[-1]["kills"])
        ck.check("result duration_ms " + d, res["duration_ms"] == round(n * 1000 / FPS))
        ck.check("digest index==result " + d, e["digest"] == res["digest"])
        # video frame count (ffprobe if available)
        meta = ffprobe_meta(os.path.join(td, "video.mp4"))
        if meta is not None:
            any_probe = True
            ck.check("video nb_frames " + d, int(meta.get("nb_frames", -1)) == n, str(meta.get("nb_frames")))
            ck.check("video 640x360 " + d, int(meta.get("width", 0)) == 640 and int(meta.get("height", 0)) == 360)
            ck.check("video 30fps " + d, meta.get("r_frame_rate") == "30/1", str(meta.get("r_frame_rate")))
    print("  (ffprobe %s)" % ("可用" if any_probe else "不可用，跳过视频帧数核对"))
    return ck.report()


# ---------------------------------------------------------------- locate
def do_locate(ck):
    idx = load_index()
    by = {}
    by_id = {}
    for e in idx["traces"]:
        by_id[e["id"]] = e
        if e.get("kind", "scene") == "scene":
            by[(e["tag"], e["scene_id"])] = e
    rv = [json.loads(l) for l in open(p("reviews", "reviews.jsonl"), encoding="utf-8") if l.strip()]
    ck.check("reviews count == 18", len(rv) == 18, str(len(rv)))
    ck.check("review ids unique", len(set(r["id"] for r in rv)) == len(rv))
    for r in rv:
        if r.get("trace_id"):
            e = by_id.get(r["trace_id"])
            key = r["trace_id"]
        else:
            key = (r["version"], r["scene_id"])
            e = by.get(key)
        ck.check("locate tag/scene " + r["id"], e is not None, str(key))
        if not e:
            continue
        ck.check("locate frame in range " + r["id"], 0 <= int(r["frame"]) < e["frames"],
                 "frame=%s frames=%s" % (r["frame"], e["frames"]))
        ck.check("locate t_ms matches frame " + r["id"], int(r["t_ms"]) == round(int(r["frame"]) * 1000 / 30),
                 "%s vs %s" % (r["t_ms"], round(int(r["frame"]) * 1000 / 30)))
        ck.check("locate evidence exists " + r["id"], os.path.isfile(p(*r["evidence"].split("/"))), r["evidence"])
        mf = re.search(r"frame_(\d+)\.png$", r["evidence"])
        if mf:
            ck.check("locate evidence frame == review frame " + r["id"], int(mf.group(1)) == int(r["frame"]),
                     "%s vs %s" % (mf.group(1), r["frame"]))
        ck.check("locate steps/expected/actual " + r["id"],
                 bool(str(r.get("steps", "")).strip()) and bool(str(r.get("expected", "")).strip())
                 and bool(str(r.get("actual", "")).strip()))
        ck.check("locate severity valid " + r["id"], r.get("severity") in ("info", "minor", "major"))
        ck.check("locate kind valid " + r["id"], r.get("kind") in ("player_review", "issue", "note", "bug"))
    # issue docs reference existing frames
    for fn in ["ISSUE-01.md", "ISSUE-02.md", "ISSUE-03.md"]:
        t = open(p("reviews", "issues", fn), encoding="utf-8").read()
        ck.check("issue doc has version+scene " + fn, ("v0." in t) and ("scene_id" in t))
    # every trace has at least one review referencing it
    covered = set((r["version"], r["scene_id"]) for r in rv)
    for t in TAGS:
        for s in SCENES:
            ck.check("review covers %s/%s" % (t, s), (t, s) in covered)
    return ck.report()


# ---------------------------------------------------------------- sources
def do_sources(ck):
    src = open(p("SOURCES.md"), encoding="utf-8").read()
    lic = open(p("LICENSE"), encoding="utf-8").read()
    ck.check("LICENSE grants training", "training" in lic.lower())
    ck.check("LICENSE grants evaluation", "evaluation" in lic.lower())
    ck.check("LICENSE grants modify", "modify" in lic.lower())
    ck.check("LICENSE grants redistribute", "redistribute" in lic.lower())
    assets = os.listdir(p("project", "assets"))
    ck.check("assets non-empty", len(assets) >= 2, str(assets))
    for a in assets:
        ck.check("SOURCES lists asset " + a, a in src)
    for s in ["src/core/sim.ts", "src/core/trace.ts", "src/core/version.ts", "src/render/render.ts",
              "src/game/boot.ts", "dist/game.js", "tools/smoke.js", "tools/make_trace.js",
              "tools/serve.js", "tools/gen_assets.mjs", "design/gdd.md"]:
        ck.check("SOURCES lists " + s, os.path.basename(s) in src)
    ck.check("SOURCES lists traces", "traces/**" in src)
    ck.check("SOURCES lists reviews", "reviews/reviews.jsonl" in src)
    ck.check("SOURCES has no third-party assets claim", "未引入任何第三方素材" in src)
    # 链接卫生：正文文档里不出现本地地址
    bad = []
    for fn in ["README.md", "ACCEPTANCE_MATRIX.md", "SOURCES.md", "AVAILABILITY.md", "CHANGELOG.md",
               "docs/format_spec.md", "docs/compliance.md"]:
        t = open(p(*fn.split("/")), encoding="utf-8").read()
        for pat in ["127.0.0.1", "localhost", "pan.baidu", "drive.google"]:
            if pat in t:
                bad.append(fn + ":" + pat)
    ck.check("docs contain no localhost/网盘 links", not bad, str(bad))
    ck.check("review evidence paths exist (sample)", os.path.isfile(p("traces", "v0.3__throne", "keyframes", "frame_00074.png")))
    return ck.report()


def main():
    ap = argparse.ArgumentParser()
    for m in ["structure", "run", "align", "locate", "sources", "all"]:
        ap.add_argument("--" + m, action="store_true")
    a = ap.parse_args()
    if not any([a.structure, a.run, a.align, a.locate, a.sources, a.all]):
        ap.print_help(); return 2
    modes = []
    if a.structure or a.all: modes.append(("structure", do_structure))
    if a.run or a.all: modes.append(("run", do_run))
    if a.align or a.all: modes.append(("align", do_align))
    if a.locate or a.all: modes.append(("locate", do_locate))
    if a.sources or a.all: modes.append(("sources", do_sources))
    allok = True
    for name, fn in modes:
        ck = Ck(name)
        ok = fn(ck)
        allok = allok and ok
    if a.all:
        print("VERIFY ALL: " + ("PASS" if allok else "FAIL"))
    return 0 if allok else 1


if __name__ == "__main__":
    sys.exit(main())