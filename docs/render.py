"""Rebuild the two offline reading editions with Python and Markdown 3."""
from pathlib import Path
import re
import markdown

root = Path(__file__).parent
css = """
*{box-sizing:border-box}html{scroll-padding-top:72px}body{margin:0;background:#f6f6f3;color:#202222;font:16px/1.85 system-ui,'Microsoft YaHei',sans-serif}
a{color:#07605f;text-underline-offset:4px;text-decoration-color:#9ebbb8}a:hover{color:#aa2825}header{background:#171b1d;color:white}
nav,main{max-width:1120px;margin:auto;padding:0 40px}nav{height:64px;display:flex;align-items:center;gap:28px;font-size:14px}nav b{letter-spacing:.2em;font:italic 900 20px Arial;letter-spacing:.17em;margin-right:auto}
nav a{color:#d2d4d4;text-decoration:none}nav a[aria-current]{color:#fff;border-bottom:2px solid #ff6958}nav a:hover{color:white}
main{padding-top:48px;padding-bottom:72px}h1,h2,h3{line-height:1.35;letter-spacing:-.025em;text-wrap:balance}
h1{font-size:clamp(28px,4vw,46px);margin:0 0 10px}h2{font-size:28px;padding-top:32px;border-top:1px solid #c9ccca;margin:56px 0 18px}
h3{font-size:23px;margin-top:38px}p,ul,ol{margin:15px 0}li{margin:10px 0}ul,ol{padding-left:1.5em}
h1+p{font-size:14px;color:#76807f;margin-bottom:26px}
img{max-width:100%;height:auto;display:block}p>img{width:100%;margin:22px 0}
.scroll{overflow:auto;margin:22px 0}
table{background:white;border-collapse:collapse;width:100%;font-size:14px;line-height:1.62;font-variant-numeric:tabular-nums;min-width:700px}
th,td{text-align:left;vertical-align:top;border-bottom:1px solid #d9ddda;padding:12px 14px}th{background:#232c30;color:#fff;font-weight:550}tbody tr:nth-child(even){background:#eef0ef}
td:first-child{font-weight:600;min-width:108px}td:has(img){padding:2px}td img{width:100%}
table:has(img){min-width:0;table-layout:fixed}table:has(img) th,table:has(img) td:first-child{min-width:0}
table:has([src*="lamp-"]) :is(th,td):first-child{width:90px}
code,pre{font:14px/1.65 Consolas,monospace}code{background:#e4e9e7;padding:2px 5px;overflow-wrap:anywhere}pre{background:#232c30;color:white;padding:20px;overflow:auto}pre code{background:none;padding:0}
.measure{background:#192125;color:white;margin:20px 0;padding:14px 16px 16px}
.measure label{cursor:pointer;font-weight:600;display:inline-flex;align-items:center;gap:8px;font-size:14px;margin-bottom:12px}
.measure input{accent-color:#f88153;width:18px;height:18px}
.measure small{color:#d5dedf;font-size:13px;display:block;margin-top:10px;line-height:1.65}
.measure-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.measure svg{display:block;width:100%}
.measure svg image{width:960px;height:660px}
.measure figcaption{padding:0 0 6px;font-size:14px}.measure figure{margin:0}
.measure:has(input:not(:checked)) g{display:none}
@media(max-width:660px){.measure-grid{grid-template-columns:auto}}
@media print{.measure{background:white;color:black}.measure small{color:#333}}
.compare{max-width:780px;margin:24px auto;background:#191d20;color:#fff}
.frame{position:relative;--reveal:50%;isolation:isolate}
.frame img{width:100%}.prev{position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--reveal)) 0 0)}
.frame:after{position:absolute;content:'';top:0;bottom:0;width:2px;background:white;left:var(--reveal);box-shadow:0 0 4px #111}
.frame span{position:absolute;top:10px;background:#12171ccc;font-size:13px;padding:3px 10px;color:white}
.l{left:10px}.r{right:10px}
.compare label{display:flex;padding:13px 18px;align-items:center;gap:16px;font-size:14px}.compare input{flex:1;min-width:30px;accent-color:#ff7867;cursor:ew-resize}
.tools{display:flex;gap:16px;flex-wrap:wrap;margin:28px 0} .tools a{background:#982e23;color:white;padding:8px 15px;text-decoration:none;font-size:14px;font-weight:600}
.tools a+a{background:#223235}footer{border-top:1px solid #ced1d0;padding-top:20px;margin-top:42px}
@media(max-width:700px){nav,main{padding-left:17px;padding-right:17px}nav{gap:15px;height:53px}nav b{font-size:16px}main{padding-top:30px}h2{font-size:23px}h3{font-size:20px}body{font-size:15px}table:has(img){font-size:12px}th,td{padding:7px}table:has([src*="lamp-"]) :is(th,td):first-child{width:54px}}
@media print{header,.tools,.compare,footer{display:none}body{background:white;font-size:10pt}main{padding:0}table{min-width:0;font-size:8pt}td,th{padding:5px}th{color:#222;background:#eee}tr,img{break-inside:avoid}h2,h3{break-after:avoid}.scroll{overflow:visible}}
"""
for name in ["ART", "OPTIMIZATION"]:
    art = name == "ART"
    html = markdown.markdown((root / (name+".md")).read_text(encoding="utf-8-sig"),
                             extensions=["tables", "fenced_code", "sane_lists"])
    html = html.replace('href="ART.md"', 'href="ART.html"').replace('href="OPTIMIZATION.md"', 'href="OPTIMIZATION.html"')
    html = html.replace('<table>', '<div class="scroll"><table>').replace('</table>', '</table></div>')
    html = html.replace('href="ART.html">大灯前后对照', 'href="ART.html#lamp">大灯前后对照')
    title = re.search('<h1>(.*?)</h1>', html).group(1)
    nav = '<b>FORMA</b><a href="ART.html">美术制作</a><a href="OPTIMIZATION.html">性能优化</a>'
    nav = nav.replace('href="'+name+'.html"', 'aria-current="page" href="'+name+'.html"')
    if art:
        html = html.replace('<h3>直接打开环车机位</h3>', '<h3 id="views">直接打开环车机位</h3>')
        extra = """<div class="tools"><a href="#views">打开两车对照机位 ↓</a><a href="#lamp">查看 911 大灯对照 ↓</a><a href="../index.html#headlight">打开网页大灯特写 ↗</a></div>"""
        html = html.replace('<h2>1', extra+'<h2>1',1)
        compare = """<section class="compare" aria-label="911 灯组前后对照">
<div class="frame"><img src="assets/lamp-after-9.jpg" alt="调整后"><img class="prev" src="assets/lamp-before-9.jpg" alt="调整前"><span class="l">调整前</span><span class="r">调整后</span></div>
<label>拖动比较斜前灯组 <input type="range" value="50" aria-label="显示调整前画面的比例" oninput="this.closest('section').querySelector('.frame').style.setProperty('--reveal', this.value+'%')"></label></section>"""
        html = html.replace('<h3>911 大灯专项对照</h3>', '<h3 id="lamp">911 大灯专项对照</h3>'+compare)
        # Fit the reference to the width and bonnet lip independently of lamp positions.
        def overlay(label, photo, body_width, seam_y):
            scale = body_width / 684
            x = 264 * scale
            y = seam_y - 63 * scale
            ellipses = ''.join(f'<ellipse cx="{480+dx:.2f}" cy="{y:.2f}" rx="{48*scale:.2f}" ry="{47*scale:.2f}"/>' for dx in (-x, x))
            marks = f'<path d="M{480-x:.2f},{y:.2f}h{x*2:.2f} M461,{seam_y}h38 M480,{seam_y-8}v16"/>'
            return f"""<figure><figcaption>{label}</figcaption>
<svg viewBox="128 222 704 228" role="img" aria-label="{label}，对照实车灯圈的投影位置">
<image href="assets/{photo}.jpg" width="960" height="660"/>
<g fill="none" stroke="#391800" stroke-width="4" opacity=".78">{ellipses}{marks}</g>
<g fill="none" stroke="#ffab42" stroke-width="2.3">{ellipses}{marks}</g></svg></figure>"""
        guides = """<div class="measure"><label><input type="checkbox" checked>叠加实拍灯圈测量线</label>
<div class="measure-grid">""" + overlay("第一轮 · 灯罩偏长，两灯靠内","911-front-initial",600,402) + overlay("校准后 · 正面机位 1","911-front",612,400) + """</div>
<small>橙色椭圆按实拍外框估算。先按车宽等比缩放，再对齐机盖前缝中点（十字）。横线连接实拍推算的两灯中心。关闭测量线可以看清渲染外圈。</small></div>"""
        html = html.replace('<h3>再回整车看一次灯距</h3>', '<h3 id="spacing">再回整车看一次灯距</h3>' + guides)
        html = html.replace('查看 911 大灯对照 ↓</a>', '查看 911 大灯对照 ↓</a><a href="#spacing">对照实拍灯距 ↓</a>')
    else:
        html = html.replace('<h2>同一批', '<div class="tools"><a href="../index.html#100">打开百车路口 ↗</a><a href="data/current.json">查看复测数据 ↗</a></div><h2>同一批',1)
    doc = f"""<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title><style>{css}</style></head><body id="top"><header><nav>{nav}</nav></header><main>{html}
<footer><a href="#top">返回顶部 ↑</a>　<a href="{name}.md">Markdown 源文档</a></footer></main></body></html>"""
    (root / (name+".html")).write_text(doc,encoding="utf-8")
