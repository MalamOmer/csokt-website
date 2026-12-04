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

## Membership registration (Join us)
The "Join us" form saves each registration to Vercel Blob (private storage).
- `api/upload.js` lets the browser upload the certificate (PDF/JPG/PNG, max 5 MB) straight to Blob
- `api/register.js` validates the form and saves it as `registrations/*.json`
- `api/admin.js` lists registrations: `/api/admin?key=YOUR_ADMIN_KEY` (add `&format=csv` to download a spreadsheet)

One-time setup in Vercel:
1. Project > Storage > Create > Blob, choose **Private**, connect it to this project (this adds `BLOB_READ_WRITE_TOKEN`).
2. Project > Settings > Environment Variables: add `ADMIN_KEY` with a long secret phrase.
3. Redeploy (Deployments > ... > Redeploy).
