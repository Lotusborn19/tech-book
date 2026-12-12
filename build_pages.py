"""Puts each lesson in pages/ into the shared page frame.

Edit the lessons in pages/, then run:  python build_pages.py
"""
import hashlib
from pathlib import Path

HERE = Path(__file__).parent
LESSONS = [
    ("binary", "Binary", "How eight switches hold a number, a letter or a color."),
    ("gates", "Logic gates", "How switches make decisions, and how decisions add up."),
    ("memory", "Memory", "How gates hold on to a bit after you let go."),
    ("computer", "A tiny computer", "Join the adder and the memory, and step through a program."),
    ("code", "Your first code", "Give the machine instructions, and run them right here."),
    ("hardware", "Light an LED", "Volts, amps and ohms, and how to not burn out a light."),
    ("flipper", "Flipper Zero", "Read the blinks from a remote, and blink a light with your own code."),
]

FRAME = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{about}">
<link rel="stylesheet" href="book.css?{css}">
</head>
<body data-lesson="{name}">
<header class="top"><a href="index.html">Tech Book</a><nav aria-label="Lessons">{nav}</nav></header>
<main>
{body}
{onward}
</main>
<script src="book.js?{js}"></script>
</body>
</html>
"""


def stamp(name):
    """A short code that changes with the file, so browsers never mix a new page
    with an old copy of it."""
    text = (HERE / name).read_text(encoding="utf-8")
    return hashlib.sha256(text.encode()).hexdigest()[:8]


def nav(current):
    return "".join(
        f'<a href="{n}.html" data-pad="{n}"{" aria-current=\"page\"" if n == current else ""}>{t}</a>'
        for n, t, _ in LESSONS)


def build():
    route = "".join(
        f'<li data-pad="{n}"><a href="{n}.html"><strong>{t}</strong><span>{about}</span></a></li>'
        for n, t, about in LESSONS)
    cover = (HERE / "pages/index.html").read_text(encoding="utf-8").replace("{{route}}", route)
    pages = [("index", "Tech Book: computers from the first switch up",
              "Learn how computers work, starting with one switch.", cover, "")]
    for i, (name, title, about) in enumerate(LESSONS):
        body = (HERE / f"pages/{name}.html").read_text(encoding="utf-8")
        if i + 1 < len(LESSONS):
            n, t, _ = LESSONS[i + 1]
            onward = f'<p class="onward"><a href="{n}.html">Next lesson: {t}</a></p>'
        else:
            onward = '<p class="onward"><a href="index.html">Back to all lessons</a></p>'
        pages.append((name, f"{title} | Tech Book", about, body, onward))
    for name, title, about, body, onward in pages:
        html = FRAME.format(title=title, about=about, name=name, nav=nav(name), body=body, onward=onward,
                            css=stamp("book.css"), js=stamp("book.js"))
        (HERE / f"{name}.html").write_text(html, encoding="utf-8", newline="\n")
        print("built", f"{name}.html")


if __name__ == "__main__":
    build()
