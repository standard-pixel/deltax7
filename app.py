"""DELTAX6's independent Flask application."""

from __future__ import annotations

import os
import secrets
from datetime import datetime, timezone

from flask import Flask, g, render_template


def create_app() -> Flask:
    app = Flask(__name__)
    app.config["TEMPLATES_AUTO_RELOAD"] = (
        os.getenv("APP_ENV", "development").strip().lower() != "production"
    )
    @app.before_request
    def create_csp_nonce():
        g.csp_nonce = secrets.token_urlsafe(18)

    @app.get("/")
    def home():
        return render_template(
            "index.html",
            current_year=datetime.now(timezone.utc).year,
        )

    @app.get("/healthz")
    def healthz():
        return {"status": "ok"}, 200

    @app.after_request
    def add_security_headers(response):
        response.headers.setdefault(
            "Content-Security-Policy",
            "default-src 'self'; "
            f"script-src 'self' https://cdn.jsdelivr.net 'nonce-{getattr(g, 'csp_nonce', '')}'; "
            "style-src 'self'; "
            "img-src 'self' data: blob:; "
            "connect-src 'self' https://cdn.jsdelivr.net; "
            "font-src 'self' data:; "
            "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
        )
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault(
            "Permissions-Policy", "camera=(), microphone=(), geolocation=()"
        )
        if os.getenv("APP_ENV", "development").strip().lower() == "production":
            response.headers.setdefault(
                "Strict-Transport-Security", "max-age=31536000; includeSubDomains"
            )
        return response

    return app


app = create_app()


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5001, debug=False)
