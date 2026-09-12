"""
Root URL configuration for Nexora AI backend.

All API routes are namespaced under /api/ to match the frontend's
VITE_API_BASE_URL default of "/api" (see frontend/src/services/api.ts).
"""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

api_patterns = [
    path("auth/", include("apps.authentication.urls")),
    path("", include("apps.users.urls")),
    path("", include("apps.organizations.urls")),
    path("", include("apps.projects.urls")),
    path("", include("apps.conversations.urls")),
    path("", include("apps.documents.urls")),
    path("", include("apps.agents.urls")),
    path("", include("apps.workflows.urls")),
    path("billing/", include("apps.billing.urls")),
    path("admin/", include("apps.admin_dashboard.urls")),
    path("", include("apps.subscriptions.urls")),
    path("", include("apps.credits.urls")),
    path("", include("apps.ai_usage.urls")),
    path("", include("apps.notifications.urls")),
    path("", include("apps.support.urls")),
]

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include(api_patterns)),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
