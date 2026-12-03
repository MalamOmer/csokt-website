# CSOKT website

One page static site for the Coalition of Civil Society Organisations in Katsina State.

## Structure
- index.html: the whole site (HTML, CSS, JS in one file)
- assets/logo.jpg: coalition logo
- assets/team/*.jpg: executive portraits (720x900)

## Deploy to Vercel
Option A, no code tools: go to vercel.com/new, choose "Deploy" from a folder or import a GitHub repo containing these files. Framework preset: Other. No build command, output directory: root.

Option B, command line:
    npm i -g vercel
    cd csokt-website
    vercel        # preview
    vercel --prod # production

## Editing content
Executives, partnerships, achievements and member lists are arrays near the bottom of index.html (search for `const team`, `const aps`, `const wins`, `const groups`).
