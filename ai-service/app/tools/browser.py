"""
Fetches and strips a web page down to readable text, for agents that need
to read a specific URL rather than run a fresh search. A thin httpx-based
fetcher today; swap in Playwright here if JS-rendered pages become common.
"""
import re

import httpx


async def fetch_page_text(url: str, max_chars: int = 8000) -> str:
    async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
        resp = await client.get(url, headers={"User-Agent": "NexoraAI-Bot/1.0"})
        resp.raise_for_status()

    html = resp.text
    text = re.sub(r"<script.*?</script>|<style.*?</style>", "", html, flags=re.DOTALL | re.IGNORECASE)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text[:max_chars]
