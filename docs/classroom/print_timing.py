"""Build optional classroom handouts with Python 3 and ReportLab 4.

Run python3 docs/classroom/print_timing.py [output-directory] from the project.
Only the paper handouts need this script. The notebook and lab use no Python.
"""
import sys
from fractions import Fraction
from math import pi
from pathlib import Path

from reportlab.graphics import renderPDF
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

for name, file in (("Book", "Vera.ttf"), ("Bold", "VeraBd.ttf")):
    pdfmetrics.registerFont(TTFont(name, file))

LAB = "https://benchplot-lab-7gn.ruddychutney512.chatgpt.site/labs/timing"
SOURCE = "https://github.com/MarkCNathan/benchplot"
INK, TEAL, DIM = "#172E2A", "#006654", "#445D58"
RULE, PALE, WARM = "#A5BAB3", "#E6F2EE", "#9F3D1F"
W, H = A4
LEFT, RIGHT = 38, W - 38
X = [Fraction(cm, 100) for cm in (25, 100, 225)]
TIMES = [10, 21, 30]


def solution():
    """Use exact arithmetic up to display rounding, independent of the app."""
    y = [Fraction(t, 10) ** 2 for t in TIMES]
    xm, ym = sum(X) / len(X), sum(y) / len(y)
    m = sum((a - xm) * (b - ym) for a, b in zip(X, y)) / sum((a - xm) ** 2 for a in X)
    b = ym - m * xm
    fitted = [m * length + b for length in X]
    errors = [a - z for a, z in zip(y, fitted)]
    r2 = 1 - sum(e ** 2 for e in errors) / sum((a - ym) ** 2 for a in y)
    return y, fitted, errors, m, b, r2


def page(dest, key):
    y, fitted, errors, m, b, r2 = solution()
    title = "Teacher key" if key else "Student sheet"
    doc = Canvas(str(dest), pagesize=A4, invariant=True, pageCompression=1)
    doc.setTitle("Benchplot | Pendulum timing | " + title)
    doc.setAuthor("Benchplot")
    doc.setSubject("Simulated pendulum data, least squares and residuals")
    doc.setCreator("Benchplot classroom handouts")

    def text(x, top, label, size=10.4, font="Book", ink=INK, align="left"):
        width = pdfmetrics.stringWidth(label, font, size)
        start = x - width * {"left": 0, "centre": .5, "right": 1}[align]
        assert 25 <= start and start + width <= W - 25, (label, start, width)
        doc.setFillColor(HexColor(ink))
        doc.setFont(font, size)
        doc.drawString(start, H - top, label)

    def line(x1, y1, x2, y2, color=RULE, weight=.65):
        doc.setLineWidth(weight)
        doc.setStrokeColor(HexColor(color))
        doc.line(x1, H - y1, x2, H - y2)

    def section(top, n, label):
        text(LEFT, top, n, 11.5, "Bold", TEAL)
        text(LEFT + 25, top, label, 13.5, "Bold")

    def answer_lines(x, top, n):
        for i in range(n):
            line(x, top + 21 * i, RIGHT, top + 21 * i)

    # A4 portrait. The upper and lower edges sit inside US Letter's fit-to-page area.
    for i in range(3):
        line(LEFT + 3 + 5 * i, 46, LEFT + 3 + 5 * i, 39 - 4 * i, TEAL, 3)
    text(LEFT + 22, 46, "Benchplot", 14, "Bold", TEAL)
    text(RIGHT, 45, title.upper() + "    /    15 MIN    /    SIMULATED DATA",
         8.6, "Bold", DIM, "right")
    line(LEFT, 58, RIGHT, 58, TEAL, 1)
    text(LEFT, 94, "Would you trust this stopwatch?", 26, "Bold")

    if key:
        text(LEFT, 117, "Give out the student sheet first. Ask for a prediction before showing Benchplot.")
        text(LEFT, 134, "The simulation uses small angles, a point-like bob and g = π² m/s² for simple numbers.")
        section(164, "01", "Find the reading worth repeating")
        text(LEFT, 185, "The 25 cm and 225 cm readings suggest T² = 4L with L in metres. That predicts")
        text(LEFT, 201, "20 s for ten swings at 1 m. The simulated stopwatch reads 21 s, one second late.")
    else:
        text(LEFT, 117, "A student times ten complete swings at three pendulum lengths. The line looks almost")
        text(LEFT, 134, "perfect. Work on paper first. You need only a pencil and a calculator.")
        section(164, "01", "Predict before you fit")
        text(LEFT, 185, "For small swings, the period squared is proportional to length. Using just the first and")
        text(LEFT, 201, "last rows, predict the time for ten swings at 100 cm. Show your reasoning.")
        answer_lines(LEFT, 225, 1)
    section(252, "02", "Check the line against the readings")
    if key:
        text(LEFT, 273, f"The free fit gives a slope of {float(m):.5f} s²/m and intercept {float(b):.5f} s².")
        text(LEFT, 289, f"R² = {float(r2):.5f}. Using g = 4π² / slope gives {4*pi**2/m:.4f} m/s². Round only at the end.")
    else:
        text(LEFT, 273, "Divide each time by ten to get period T, then square it. The fitted values below come")
        text(LEFT, 289, f"from a line with a free intercept. R² = {float(r2):.5f}. Residual = measured T² minus fitted T².")

    doc.setFillColor(HexColor(PALE))
    doc.rect(LEFT, H - 328, RIGHT - LEFT, 24, fill=1, stroke=0)
    headers = ["Length (cm)", "10 swings (s)", "T² (s²)", "Fitted T² (s²)", "Residual (s²)"]
    cols = [LEFT + (i + .5) * (RIGHT - LEFT) / 5 for i in range(5)]
    for x, label in zip(cols, headers):
        text(x, 320, label, 9.3, "Bold", INK, "centre")
    for i, length in enumerate(X):
        items = [str(int(length * 100)), str(TIMES[i]), f"{float(y[i]):.2f}" if key else "",
                 f"{float(fitted[i]):.4f}", f"{float(errors[i]):+.3f}" if key else ""]
        for j, (x, label) in enumerate(zip(cols, items)):
            text(x, 347 + 27 * i, label, 11, "Bold" if key and j in (2, 4) else "Book",
                 TEAL if key and j in (2, 4) else INK, "centre")
        line(LEFT, 355 + 27 * i, RIGHT, 355 + 27 * i)
    if key:
        text(LEFT, 428, "At 100 cm, the residual is 4.4100 - 4.1422 = +0.2678 s². The table rounds to 0.001 s².",
             9.6, "Book", DIM)
    else:
        text(LEFT, 428, "Round each residual to 0.001 s². Keep the sign. A positive value sits above the line.",
             9.6, "Book", DIM)

    section(460, "03", "What does R² miss?" if key else "Plot all three residuals")
    text(LEFT, 484, "Residual (s²)", 9.1, "Bold", DIM)
    x0, x1, zero, dy = LEFT + 35, LEFT + 238, 555, 19
    xpos = [x0 + float(a) / 2.5 * (x1 - x0) for a in X]
    for i in range(-3, 4):
        ygrid = zero - i * dy
        line(x0, ygrid, x1, ygrid, RULE if i else INK, .4 if i else 1.1)
        if abs(i) in (0, 3):
            text(x0 - 6, ygrid + 3, f"{i/10:+.1f}" if i else "0", 9, "Book", DIM, "right")
    line(x0, zero - 3*dy, x0, zero + 3*dy)
    for x, length, err in zip(xpos, X, errors):
        line(x, zero - 3*dy, x, zero + 3*dy, RULE, .45)
        text(x, 627, f"{float(length):g}", 9, "Book", DIM, "centre")
        if key:
            yp = zero - float(err) * 10 * dy
            line(x, zero, x, yp, TEAL, 1.7)
            doc.setFillColor(HexColor(WARM))
            doc.circle(x, H - yp, 3.6, fill=1, stroke=0)
    text((x0+x1)/2, 643, "Length (m)", 9.1, "Bold", DIM, "centre")
    side = LEFT + 261
    if key:
        answers = [
            "Repeat the 100 cm timing first.",
            "It has the largest absolute residual.",
            "All three points influence the fit.",
            "So changing one time shifts the line",
            "and changes the other residuals too.",
            "",
            "Three points cannot prove the cause.",
            "Keep the originals. Check swing count,",
            "length reference and release angle."
        ]
        for i, s in enumerate(answers):
            text(side, 492 + i * 17, s, 10.3, "Bold" if i == 0 else "Book")
    else:
        text(side, 493, "Which timing would you repeat first?", 10.5, "Bold")
        text(side, 510, "Use the graph to explain your choice.")
        answer_lines(side, 536, 2)
        text(side, 586, "What else would you check before")
        text(side, 602, "blaming the stopwatch?")
        answer_lines(side, 626, 2)
    section(679, "04", "One second early or one second late")
    if key:
        text(LEFT, 700, "Squaring gives 3.61, 4.00 and 4.41 s² at 19, 20 and 21 s. Relative to 20 s, the changes")
        text(LEFT, 717, "are -0.39 and +0.41 s². The square makes a late error larger in magnitude. A residual")
        text(LEFT, 734, "uses the new fitted line, so +0.41 s² and +0.268 s² answer different questions.")
    else:
        text(LEFT, 700, "At 100 cm, compare 19 s and 21 s with an on-time reading of 20 s for ten swings.")
        text(LEFT, 717, "Which changes T² more? Show the change in each case before refitting the line.")
        answer_lines(LEFT, 741, 1)

    line(LEFT, 756, RIGHT, 756, TEAL, 1)
    text(LEFT, 776, "Try the timing lab", 10.4, "Bold", TEAL)
    text(LEFT + 118, 776, "Compare 1 s early, On time and 1 s late.", 9.8)
    text(LEFT, 793, "On paper, use the table above. Offline, open Benchplot.html and choose", 9, "Book", DIM)
    text(LEFT, 807, "Try the timing lab.   github.com/MarkCNathan/benchplot", 9, "Book", DIM)
    qr = QrCodeWidget(LAB, barWidth=56, barHeight=56, barLevel="M")
    d = Drawing(56, 56)
    d.add(qr)
    renderPDF.draw(d, doc, RIGHT - 56, H - 817)
    doc.linkURL(LAB, (LEFT, H-780, LEFT+113, H-763), relative=0)
    doc.linkURL(LAB, (RIGHT-56, H-817, RIGHT, H-761), relative=0)
    doc.linkURL(SOURCE, (LEFT+85, H-813, LEFT+300, H-797), relative=0)
    doc.showPage()
    doc.save()


if __name__ == "__main__":
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent
    folder.mkdir(parents=True, exist_ok=True)
    page(folder / "timing-student.pdf", False)
    page(folder / "timing-teacher.pdf", True)
