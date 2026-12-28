"""Build the two offline kits from this checkout using Node and standard Python."""
import argparse
from pathlib import Path
import re
from subprocess import run
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]


def practice_page():
    """Keep links usable in both a source checkout and a standalone kit."""
    page = (HERE / 'Start.html').read_text(encoding='utf-8')
    links = {
        'timing-student.pdf': 'Student.pdf',
        '../../labs/timing.html': 'Benchplot.html#lesson',
        '../../index.html': 'Benchplot.html',
        '../../index.html#timing=210': 'Benchplot.html#timing=210',
        '../../LICENSE': 'LICENSE.txt',
    }
    for source, target in links.items():
        link = f'href="{source}"'
        if link not in page:
            raise ValueError(f'Missing link in Start.html: {source}')
        page = page.replace(link, f'href="{target}"')
    return page.encode('utf-8')


def write_kit(folder, filename, files):
    with ZipFile(filename, 'w') as archive:
        for name, data in files.items():
            # A fixed timestamp and permissions keep local metadata out of the kit.
            info = ZipInfo(f'{folder}/{name}')
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data, compress_type=ZIP_DEFLATED)
    print(filename)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('version', help='Release tag, for example v0.2.2')
    parser.add_argument('--out', type=Path, default=ROOT / 'classroom-kits')
    args = parser.parse_args()
    if not re.fullmatch(r'v[0-9]+\.[0-9]+\.[0-9]+', args.version):
        parser.error('Use a tag of the form v1.2.3')
    run(['node', 'bundle.mjs'], cwd=ROOT, check=True)
    args.out.mkdir(parents=True, exist_ok=True)
    student = {
        'Start.html': practice_page(),
        'Student.pdf': (HERE / 'timing-student.pdf').read_bytes(),
        'Benchplot.html': (ROOT / 'Benchplot.html').read_bytes(),
        'LICENSE.txt': (ROOT / 'LICENSE').read_bytes(),
    }
    teacher = {
        **student,
        'Teacher/Guide.txt': (HERE / 'Guide.txt').read_bytes(),
        'Teacher/Answer-key.pdf': (HERE / 'timing-teacher.pdf').read_bytes(),
    }
    # The kits may be extracted alongside one another in the same directory.
    name = 'Benchplot-Classroom'
    version = args.version
    write_kit(f'{name}-Student-{version}', args.out / f'{name}-Student-{version}.zip', student)
    write_kit(f'{name}-Teacher-{version}', args.out / f'{name}-{version}.zip', teacher)


if __name__ == '__main__':
    main()
