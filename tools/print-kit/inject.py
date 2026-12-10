"""Add (or update) the Canon Print Kit in a Home Learning Canon hub or library HTML file.
Usage: python inject.py <input.html> <output.html>
Idempotent: an older kit between the markers is replaced. Nothing else in the file changes."""
import sys, re, pathlib
here = pathlib.Path(__file__).resolve().parent
kit = (here / 'canon-print-kit.js').read_text(encoding='utf-8')
src, dst = sys.argv[1], sys.argv[2]
html = open(src, encoding='utf-8', newline='').read()
START, END = '<!-- canon-print-kit:start -->', '<!-- canon-print-kit:end -->'
block = f'{START}<script>{kit}</script>{END}'
if START in html:
    html = re.sub(re.escape(START) + '.*?' + re.escape(END), lambda m: block, html, flags=re.S)
else:
    # Learning Library: its app lives in a block scope, so expose a read-only hook for the kit.
    ANCHOR = "navEl.querySelectorAll('button').forEach(b=>b.onclick=()=>navigate(b.dataset.mode));\nrender();\n}"
    if 'const SK=id=>DATA.skills.find' in html and ANCHOR in html and '__canonLib' not in html:
        HOOK = ("navEl.querySelectorAll('button').forEach(b=>b.onclick=()=>navigate(b.dataset.mode));\n"
                "/* canon-print-kit hook: read-only view of the open lesson */\n"
                "window.__canonLib={skill:()=>skill?S():null,engine:E,all:()=>DATA.skills,select:id=>{skill=id;opId=SK(id).ops[0].id;},nav:navEl};\n"
                "render();\n}")
        html = html.replace(ANCHOR, HOOK, 1)
    i = html.rfind('</body>')
    if i < 0: sys.exit('no </body> found')
    html = html[:i] + block + html[i:]
open(dst, 'w', encoding='utf-8', newline='').write(html)
print('ok', dst, len(html))
