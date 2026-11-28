# DELTAX6

An independent, experimental website project built with Flask, Jinja, CSS, and modular JavaScript. DELTAX6 is intentionally a flexible project name; the copy and concept studies do not claim a real company, client, or completed engagement.

## Run locally

Use Python 3.11 or newer for local development:

```powershell
py -3 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python app.py
```

Open <http://127.0.0.1:5001>. GSAP 3.15.1 and ScrollTrigger are included locally in `static/vendor`. Three.js 0.183.0 and its room environment are imported from pinned jsDelivr URLs. If the Three.js CDN or WebGL is unavailable, the page keeps its CSS artwork visible.

The contact links open the supplied email address and WhatsApp chat. WhatsApp opens with a prefilled project inquiry. The site does not store or send form submissions.

## Deploy

The `Procfile` starts the app through Gunicorn, a production WSGI server. On a Linux based Python host, install dependencies with `pip install -r requirements.txt`, then use the Procfile start command (or `gunicorn --bind 0.0.0.0:$PORT --access-logfile - app:app` if the host asks for one). Set `APP_ENV=production` in the host environment to enable production template and HTTPS security settings. The health check endpoint is `/healthz`.

Gunicorn does not run natively on Windows; keep using `python app.py` for local Windows development and use the Gunicorn start command on a Linux host.

## Structure

```text
app.py
Procfile
requirements.txt
templates/
  base.html
  index.html
static/
  css/style.css
  js/main.js
  js/animations.js
  js/three-scene.js
  vendor/                GSAP 3.15.1 and ScrollTrigger
  images/projects/*.svg
```

The project tiles are clearly labeled conceptual studies. Replace their titles, descriptions, and artwork only when DELTAX6's purpose and approved content are known.
