# CV

LaTeX source of the CV, moved here from Overleaf on 26 December 2026. It compiles locally with XeLaTeX (MiKTeX).

```bash
cd front
npm run cv                 # English and Spanish CV, into cv/build/
npm run cv -- cv           # one document, by file name
```

| File | What it is |
|---|---|
| `cv.tex` | Previous CV in English, kept from Overleaf |
| `cv-applied-ai.tex` | Current CV, in English. Source of the PDF the site serves: one page, one column, IBM Plex (no Fontin needed) |
| `juan-lara-cv-ESP.tex` | CV in Spanish, an older version with an economics profile |
| `cover letter.tex` | Cover letter template |
| `Base.tex` | Blank CV template |
| `Util/header.tex` | Packages, fonts, colours, page geometry |
| `Util/fuctions.tex` | The `\cv...` commands the documents are written with |
| `Util/Fonts/` | Fontin. Not in git, see below |

## On a new machine

Install MiKTeX (or TeX Live) and Node. The Fontin fonts are not in this public repository because their licence does not clearly allow redistribution. Take the four `.otf` files (`Regular`, `Bold`, `Italic`, `SmallCaps`) from `CV_Overleaf_2026-12-26.zip` in private storage and put them in `cv/Util/Fonts/`. That zip also holds the superseded versions of the CV.

## Publish

`build/` is ignored by git. The site links to `front/public/documents/CV___EN.pdf`; the build never touches it. To publish a new version, check `build/cv-applied-ai.pdf` and copy it over that file.

In a URL passed to a `\cv...` command, write `#` as `\#`. A bare `#` inside a macro argument is a LaTeX error.

## How to write it

1. **Each section has its level of detail.** The summary says what problem you solve and for whom, with no tool names. Bullets say what changed. Tool names go in Skills, where a recruiter or a parser looks for them. The method belongs in the interview.
2. **A bullet answers three questions:** what was at stake, what you decided or built, and what is different now. If it only describes how it works, rewrite it.
3. **Numbers a stranger understands.** "The right source for 95% of questions, up from 86%", not a metric name or a p-value. Use only numbers you can define when asked.
4. **Write what exists.** Built, automated, took to production. No "designed" or "helped". Say "production" only for what runs in production, and be ready to give the status of the rest.
5. **Fewer bullets.** About three for the current role, two or three for the rest. Cut anything that does not support the role you are applying for.

## What happens after you apply

Checked in December 2026 in the vendors' own documentation.

- **Greenhouse** [fails to parse](https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse) columns, tables, graphics, contact details in headers or footers, and files over 2.5 MB. Its optional [Talent Matching](https://support.greenhouse.io/hc/en-us/articles/41396009937307-Talent-Matching) groups candidates by how well they match and highlights keywords. It does not reject on its own.
- **Ashby** has an optional [AI review](https://docs.ashbyhq.com/ai-assisted-application-review) that checks the resume against each criterion the recruiter wrote: meets, does not meet, undecided.

So: one column, real text, contact details in the body, visible URLs, standard section names, and the standard term next to the plain claim ("retrieval", "evaluation", "production"). A criterion is met by evidence in a bullet, not by a word in Skills.
