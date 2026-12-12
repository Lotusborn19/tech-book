# Tech Book

Learn how computers work, starting with one switch. Every lesson has something to flip, build or run.

1. **Binary**: how eight switches hold a number, a letter or a color
2. **Logic gates**: how switches make decisions, and how decisions add up
3. **Memory**: how gates hold on to a bit after you let go
4. **A tiny computer**: step through a program, and write one with switches
5. **Your first code**: write and run JavaScript right on the page
6. **Light an LED**: volts, amps and ohms, and how to not burn out a light
7. **Flipper Zero**: read the blinks from a remote, and blink a light with your own code

## Read it

Open `index.html` in any browser. It works offline and needs nothing installed.

## Change it

- Lessons are in `pages/`. After editing one, or `book.css` or `book.js`, run `python build_pages.py` to rebuild the pages.
- To add a lesson, put it in `pages/` and add a line to `LESSONS` in `build_pages.py`.
- `book.css` is the look. `book.js` is the switches, gates, code runner and quizzes.
