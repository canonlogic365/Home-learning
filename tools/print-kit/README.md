# Canon Print Kit

Adds a **🖨 Print** button to the Grade 3 Learning Hub (all four subjects) and the Canon Learning Library.

- **Print lesson**: the whole lesson as a black-and-white handout.
- **Print practice sheet**: new problems every time, from the lesson's own generators or question pool.
- **Print answer key**: matches the last practice sheet printed for that lesson (same sheet code, e.g. `MA-7QXV`). You can also tick "Add the answer key as the last page".

Every sheet has a Name / Date line. Pictures (equal groups, arrays, area grids, sharing) are drawn from the problem's own numbers.

## Rebuild after changing the kit

```
python tools/print-kit/inject.py index.html index.html
python tools/print-kit/inject.py library.html library.html
```

The injector is idempotent: it replaces the kit between the `canon-print-kit` markers and changes nothing else.
