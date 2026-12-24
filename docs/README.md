# Messenger Next Guide

Static documentation for `Messenger Next`.

## Local preview

From the repository root, serve the static files with Python 3:

```sh
python -m http.server 4173 --bind 127.0.0.1 --directory docs
```

Open `http://127.0.0.1:4173/`. No build step is required. This preview
does not apply Vercel redirects or response headers.

## Vercel

In the public `rozsazoltan/messenger` repository, create a Vercel project with
`docs` as its Root Directory. Use the `Other` framework preset and leave the
build command and output directory empty. Vercel serves `index.html` directly.

The intended production domain is [messengerdesktop.vercel.app](https://messengerdesktop.vercel.app).
