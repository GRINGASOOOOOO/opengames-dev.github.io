#!/usr/bin/env python3
"""Build Football Striker as one self-contained HTML file.

    python3 tools/build-single-file.py OUT.html            # a whole page that runs from file://
    python3 tools/build-single-file.py OUT.html --claude   # the claude.ai page (body content only)

Stylesheets and scripts from football-striker/index.html are inlined in their order, and
tools/claude-cloud-save.js and tools/claude-manager-brain.js are added after them (they do
nothing outside claude.ai). The site itself has no build step; this only packages the game for
places that need a single file.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
GAME = ROOT / 'football-striker'

def build(claude):
    src = (GAME / 'index.html').read_text()
    def path(ref): return (GAME / ref.split('?')[0]).resolve()
    scripts = re.findall(r'\s*<script src="([^"]+)" defer></script>', src)
    src = re.sub(r'\s*<script src="[^"]+" defer></script>', '', src)
    src = re.sub(r'\s*<link rel="icon"[^>]*>', '', src)
    src = re.sub(r'<link rel="stylesheet" href="([^"]+)">', lambda m: '<style>\n' + path(m.group(1)).read_text() + '\n  </style>', src)
    src = re.sub(r'<a class="back-link" href="[^"]*">[^<]*</a>', '<span class="back-link">OpenGames</span>', src)
    code = [path(s).read_text() for s in scripts] + [(ROOT / 'tools' / name).read_text() for name in ('claude-cloud-save.js', 'claude-manager-brain.js')]
    body = ''.join('\n  <script>\n' + c.replace('</script', '<\\/script') + '\n  </script>' for c in code)
    assert src.count('</body>') == 1
    src = src.replace('</body>', body + '\n</body>')
    left = re.findall(r'(?:src|href)="(?!#|data:|https?:)[^"]+"', src)
    assert not left, left
    if not claude:
        return src
    # claude.ai wraps the page in its own document: keep the head's title and styles, move the
    # body's class and data attributes onto the real body before anything renders.
    head = re.search(r'<head>(.*?)</head>', src, re.S).group(1)
    styles = ''.join(re.findall(r'<style>.*?</style>', head, re.S))
    attrs = re.search(r'<body([^>]*)>', src).group(1)
    cls = re.search(r'class="([^"]*)"', attrs).group(1)
    game = re.search(r'data-game="([^"]*)"', attrs).group(1)
    inner = re.search(r'<body[^>]*>(.*)</body>', src, re.S).group(1)
    return ('<title>Football Striker</title>\n' + styles + '\n<style>body { background: var(--paper); }</style>' +
            f'\n<script>document.body.className = "{cls}"; document.body.dataset.game = "{game}";</script>' + inner)

if __name__ == '__main__':
    out = pathlib.Path(sys.argv[1])
    out.write_text(build('--claude' in sys.argv[2:]))
    print(f'wrote {out} ({out.stat().st_size // 1024} KB)')
