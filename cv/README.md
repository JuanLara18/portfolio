# CV

LaTeX source of the CV, moved here from Overleaf on 26 December 2026. It compiles locally with XeLaTeX (MiKTeX).

```bash
cd front
npm run cv                 # English and Spanish CV, into cv/build/
npm run cv -- cv           # one document, by file name
```

| File | What it is |
|---|---|
| `cv.tex` | Current CV, in English. Source of the PDF the site serves |
| `juan-lara-cv-ESP.tex` | CV in Spanish, an older version with an economics profile |
| `cover letter.tex` | Cover letter template |
| `Base.tex` | Blank CV template |
| `Util/header.tex` | Packages, fonts, colours, page geometry |
| `Util/fuctions.tex` | The `\cv...` commands the documents are written with |
| `Util/Fonts/` | Fontin. Not in git, see below |

## On a new machine

Install MiKTeX (or TeX Live) and Node. The Fontin fonts are not in this public repository because their licence does not clearly allow redistribution. Take the four `.otf` files (`Regular`, `Bold`, `Italic`, `SmallCaps`) from `CV_Overleaf_2026-12-26.zip` in private storage and put them in `cv/Util/Fonts/`. That zip also holds the superseded versions of the CV.

## Publish

`build/` is ignored by git. The site links to `front/public/documents/CV___EN.pdf`; the build never touches it. To publish a new version, check `build/cv.pdf` and copy it over that file.

In a URL passed to a `\cv...` command, write `#` as `\#`. A bare `#` inside a macro argument is a LaTeX error.
