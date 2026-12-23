"""בונה עותק עצמאי של אתר השיעור, עם index.html בשורש, בשביל הדף הפרטי של ההרצאה.
שימוש: python3 team/export-lesson.py <תיקיית יעד ריקה>
מועתקים רק קבצים שהשיעור טוען. חומר מ-team/ לא נכנס."""
import re, shutil, sys
from pathlib import Path

root, out = Path(__file__).resolve().parent.parent, Path(sys.argv[1])
if out.exists() and any(out.iterdir()):
    sys.exit('The target folder is not empty')
HOME = 'https://claude.ai/artifact/Eotm3xUrYiVodsP1xBkP61'
html = (root / 'lesson/index.html').read_text('utf-8')

def fix_path(m):
    p = m[2]
    return m[1] + (p[3:] if p.startswith('../') else 'lesson/' + p) + '"'

html = html.replace('href="../index.html"', f'href="{HOME}" target="_blank" rel="noopener"')
html = re.sub(r'((?:src|href)=")((?!https:)[^"#]+)"', fix_path, html)
html = html.replace('</title>', '</title>\n<meta name="claude:search" content="Interactive class lesson on the Megatron-LM paper, about 100 minutes, with optional steps at the end. Excerpts from the paper, simulators of parallelism, communication, the pipeline bubble and optimizations, and questions for discussion.">', 1)
files = {f for f in re.findall(r'(?:src|href)="((?!https:)[^"#]+)"', html)}
for folder in ('assets/figures', 'assets/fonts', 'lesson/assets/extras', 'lesson/js/sims'):
    files |= {str(f.relative_to(root)) for f in (root / folder).iterdir() if f.is_file()}
for f in sorted(files):
    dst = out / f
    dst.parent.mkdir(parents=True, exist_ok=True)
    if f.startswith('lesson/js/') and f.endswith('.js'):
        text = (root / f).read_text('utf-8')
        text = text.replace('"assets/extras/', '"lesson/assets/extras/').replace('../assets/', 'assets/')
        dst.write_text(text, 'utf-8')
    else:
        shutil.copyfile(root / f, dst)
(out / 'index.html').write_text(html, 'utf-8')
print(len(files) + 1, 'files')
