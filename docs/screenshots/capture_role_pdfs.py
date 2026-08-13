"""
Capture viewport screenshots of main Aureon pages per role and build
screenshot-only PDFs (no captions / overview text).
"""

from __future__ import annotations

import json
import urllib.request
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas

BASE = "http://localhost:5173"
API = "http://127.0.0.1:8000/api"
OUT_DIR = Path(__file__).resolve().parent / "role-tours"
SHOT_DIR = OUT_DIR / "_shots"
PASSWORD = "password"

# Lean set of main feature pages visible to each role type.
ROLES: list[dict] = [
    {
        "slug": "super-admin",
        "email": "superadmin@aiboa.local",
        "pages": [
            "/app/platform/dashboard",
            "/app/platform/tenants",
            "/app/platform/plans",
        ],
    },
    {
        "slug": "owner",
        "email": "owner@demo.local",
        "pages": [
            "/app/dashboard",
            "/app/management/customers",
            "/app/management/finance/invoices",
            "/app/management/team",
            "/app/operations/approvals",
            "/app/settings/general",
        ],
    },
    {
        "slug": "business-admin",
        "email": "admin@demo.local",
        "pages": [
            "/app/dashboard",
            "/app/management/customers",
            "/app/management/finance/invoices",
            "/app/management/team",
            "/app/system/subscription",
            "/app/ai/documents",
        ],
    },
    {
        "slug": "finance-manager",
        "email": "finance@demo.local",
        "pages": [
            "/app/dashboard",
            "/app/management/customers",
            "/app/management/finance/invoices",
            "/app/management/finance/overdue",
            "/app/operations/approvals",
            "/app/ai/forecasts",
        ],
    },
    {
        "slug": "viewer",
        "email": "viewer@demo.local",
        "pages": [
            "/app/dashboard",
            "/app/management/customers",
            "/app/management/finance/invoices",
            "/app/ai/assistant",
            "/app/ai/forecasts",
        ],
    },
]


def login_token(email: str) -> str:
    payload = json.dumps({"email": email, "password": PASSWORD}).encode()
    req = urllib.request.Request(
        f"{API}/login",
        data=payload,
        headers={"Content-Type": "application/json", "Accept": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode())
    token = data.get("token") or data.get("data", {}).get("token")
    if not token:
        raise RuntimeError(f"No token for {email}: {data.keys()}")
    return token


def images_to_pdf(image_paths: list[Path], pdf_path: Path) -> None:
    if not image_paths:
        raise RuntimeError(f"No images for {pdf_path}")

    first = Image.open(image_paths[0])
    w, h = first.size
    first.close()

    c = canvas.Canvas(str(pdf_path), pagesize=(w, h))
    for path in image_paths:
        img = Image.open(path)
        iw, ih = img.size
        c.setPageSize((iw, ih))
        c.drawImage(ImageReader(img), 0, 0, width=iw, height=ih, preserveAspectRatio=True, mask="auto")
        c.showPage()
        img.close()
    c.save()


def wait_for_app(page) -> None:
    page.wait_for_load_state("domcontentloaded")
    # App shell brand in sidebar (or main content after auth).
    try:
        page.wait_for_selector("text=Aureon", timeout=20000)
    except Exception:
        page.wait_for_timeout(1500)
    page.wait_for_load_state("networkidle", timeout=15000)
    page.wait_for_timeout(600)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    SHOT_DIR.mkdir(parents=True, exist_ok=True)

    all_images: list[Path] = []
    role_pdfs: list[Path] = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)

        for role in ROLES:
            email = role["email"]
            slug = role["slug"]
            token = login_token(email)
            role_images: list[Path] = []

            # Fresh context so AuthProvider boots with the token already present.
            context = browser.new_context(
                viewport={"width": 1440, "height": 900},
                device_scale_factor=1.25,
            )
            context.add_init_script(
                f"localStorage.setItem('aiboa_token', {json.dumps(token)});"
            )
            page = context.new_page()

            for idx, path in enumerate(role["pages"], start=1):
                page.goto(f"{BASE}{path}", wait_until="domcontentloaded")
                wait_for_app(page)
                page.wait_for_timeout(700)

                # Ensure we actually landed in the app (not bounced to login).
                if "/login" in page.url:
                    raise RuntimeError(f"Auth failed for {email} on {path}")

                shot = SHOT_DIR / f"{slug}-{idx:02d}.png"
                page.screenshot(path=str(shot), full_page=False)
                role_images.append(shot)
                all_images.append(shot)
                print(f"captured {slug} {path}")

            pdf_path = OUT_DIR / f"Aureon-{slug}.pdf"
            images_to_pdf(role_images, pdf_path)
            role_pdfs.append(pdf_path)
            print(f"wrote {pdf_path}")
            context.close()

        combined = OUT_DIR / "Aureon-All-Roles-Main-Features.pdf"
        images_to_pdf(all_images, combined)
        print(f"wrote {combined}")

        browser.close()

    print("DONE")
    for pdf in role_pdfs + [OUT_DIR / "Aureon-All-Roles-Main-Features.pdf"]:
        print(pdf)


if __name__ == "__main__":
    main()
