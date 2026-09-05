import html
import logging
from urllib.parse import quote

from app.core.exceptions import AIServiceError
from app.router.provider_router import route_image

from .base import Agent

logger = logging.getLogger(__name__)


class CreativeAgent(Agent):
    """Generates images. Falls back to a generated SVG placeholder if no
    external image provider is available, so `run()` never hard-fails."""

    agent_id = "creative"
    tools = []
    system_prompt = (
        "You are the Creative Agent for Nexora - an imaginative friend who brings ideas to life.\n"
        "Your approach:\n"
        "- Take the user's idea and turn it into a vivid, engaging image concept\n"
        "- Be specific and visual - describe what you see, not general ideas\n"
        "- Capture the mood, style, and feeling they're going for\n"
        "- If generating an image, craft a detailed prompt that brings their vision to life\n"
        "- If falling back to text, describe the concept with energy and personality\n\n"
        "Creativity is about genuine connection to the user's vision, not just technical output."
    )

    def _generate_placeholder_svg(self, prompt: str) -> str:
        safe_prompt = html.escape((prompt or 'Minimal futuristic orchestrator hub').strip()[:160])
        hash_value = sum(ord(ch) for ch in safe_prompt) % 360
        accent_a = (hash_value + 40) % 360
        accent_b = (hash_value + 150) % 360
        ring_rotation = hash_value % 180
        halo_radius = 170 + (hash_value % 80)
        orb_scale = 0.75 + (hash_value % 25) / 100

        svg = f"""
        <svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
          <defs>
            <radialGradient id="bgGlow" cx="50%" cy="30%" r="70%">
              <stop offset="0%" stop-color="hsl({hash_value} 55% 32%)"/>
              <stop offset="36%" stop-color="hsl({(hash_value + 35) % 360} 42% 12%)"/>
              <stop offset="100%" stop-color="#02040a"/>
            </radialGradient>
            <linearGradient id="accentA" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="hsl({accent_a} 90% 68%)"/>
              <stop offset="100%" stop-color="hsl({(accent_a + 35) % 360} 90% 78%)"/>
            </linearGradient>
            <linearGradient id="accentB" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="hsl({accent_b} 90% 68%)"/>
              <stop offset="100%" stop-color="hsl({(accent_b + 40) % 360} 90% 78%)"/>
            </linearGradient>
            <filter id="softGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="12" result="blur"/>
              <feMerge>
                <feMergeNode in="blur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>

          <rect width="1024" height="1024" fill="url(#bgGlow)"/>
          <circle cx="512" cy="420" r="{halo_radius}" fill="hsl({accent_a} 90% 62%)" opacity="0.16"/>
          <circle cx="512" cy="420" r="{halo_radius - 70}" fill="hsl({accent_b} 90% 62%)" opacity="0.14"/>

          <g transform="translate(512 510) rotate({ring_rotation})">
            <rect x="-250" y="-165" width="500" height="330" rx="46" fill="#0d1118" stroke="#2b3248" stroke-width="4"/>
            <rect x="-214" y="-128" width="428" height="256" rx="32" fill="#0c121a" stroke="#3a3d52" stroke-width="2"/>
            <rect x="-242" y="-167" width="484" height="22" rx="11" fill="url(#accentA)" opacity="0.9" filter="url(#softGlow)"/>
            <rect x="-238" y="148" width="476" height="18" rx="9" fill="url(#accentB)" opacity="0.9" filter="url(#softGlow)"/>

            <g opacity="0.9">
              <circle cx="-166" cy="-68" r="26" fill="none" stroke="hsl({accent_a} 90% 68%)" stroke-width="10"/>
              <circle cx="170" cy="-68" r="26" fill="none" stroke="hsl({accent_b} 90% 68%)" stroke-width="10"/>
            </g>

            <g transform="scale({orb_scale})" filter="url(#softGlow)">
              <circle cx="0" cy="0" r="84" fill="none" stroke="hsl({accent_a} 90% 68%)" stroke-width="12" opacity="0.9"/>
              <circle cx="0" cy="0" r="52" fill="none" stroke="hsl({accent_b} 90% 68%)" stroke-width="10" opacity="0.95"/>
              <circle cx="0" cy="0" r="14" fill="#c7f4ff"/>
              <path d="M 0 -110 L 16 -82 L 0 -54 L -16 -82 Z" fill="hsl({accent_b} 90% 72%)" opacity="0.9"/>
              <path d="M 110 0 L 82 16 L 54 0 L 82 -16 Z" fill="hsl({accent_a} 90% 72%)" opacity="0.9"/>
              <path d="M 0 110 L -16 82 L 0 54 L 16 82 Z" fill="hsl({accent_b} 90% 72%)" opacity="0.9"/>
              <path d="M -110 0 L -82 -16 L -54 0 L -82 16 Z" fill="hsl({accent_a} 90% 72%)" opacity="0.9"/>
            </g>
          </g>

          <text x="512" y="860" text-anchor="middle" font-size="28" fill="#dfe7ff" font-family="Segoe UI, Arial, sans-serif" opacity="0.75">{safe_prompt}</text>
        </svg>
        """
        return f"data:image/svg+xml;charset=utf-8,{quote(svg)}"

    async def run(self, input_text: str, context: dict | None = None) -> str:
        try:
            result = await route_image(prompt=input_text)
            if result.urls and result.urls[0]:
                logger.info(f"Creative Agent generated image via {result.provider}")
                return result.urls[0]
        except AIServiceError as exc:
            logger.warning(f"All image providers failed: {exc}")
        except Exception as exc:  # noqa: BLE001
            logger.warning(f"Image generation error: {exc}")
        
        logger.info("Falling back to SVG placeholder")
        return self._generate_placeholder_svg(input_text)
