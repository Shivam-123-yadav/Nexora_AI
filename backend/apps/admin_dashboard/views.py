from datetime import timedelta

from django.conf import settings
from django.db import connection
from django.db.models import Count, Max, Q, Sum
from django.utils import timezone
from rest_framework import status
from rest_framework.generics import ListCreateAPIView, ListAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.ai_usage.models import AIUsageLog, ProviderPricing
from apps.audit.models import AuditLog
from apps.audit.services import log_action
from apps.billing.models import BillingTransaction, PaymentOrder, Plan
from apps.credits.models import CreditLedger
from apps.documents.models import Document
from apps.projects.models import Project
from apps.subscriptions.models import Subscription
from apps.users.models import User
from apps.workflows.models import WorkflowRun
from .permissions import IsSuperUser
from .serializers import AdminAuditSerializer, AdminCreditLedgerSerializer, AdminTransactionSerializer, AdminUsageSerializer, AdminUserCreateSerializer, AdminUserSerializer
from .provider_catalog import ROUTING, provider_rows


class AdminBase:
    permission_classes = [IsAuthenticated, IsSuperUser]

    @staticmethod
    def since(request):
        value = request.query_params.get("range", "30d")
        now = timezone.now()
        if value == "today":
            return now.replace(hour=0, minute=0, second=0, microsecond=0)
        if value == "7d":
            return now - timedelta(days=7)
        if value == "month":
            return now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        return now - timedelta(days=30)


class AdminOverviewView(AdminBase, APIView):
    def get(self, request):
        since = self.since(request)
        users = User.objects.all()
        usage = AIUsageLog.objects.filter(created_at__gte=since)
        transactions = BillingTransaction.objects.filter(created_at__gte=since)
        successful = usage.filter(status="succeeded")
        revenue = transactions.filter(status="completed", amount_paise__gt=0).aggregate(total=Sum("amount_paise"))["total"] or 0
        plan_counts = dict(users.values("plan").annotate(total=Count("id")).values_list("plan", "total"))
        return Response({
            "range": request.query_params.get("range", "30d"),
            "users": {
                "total": users.count(),
                "active": users.filter(is_active=True).count(),
                "new": users.filter(date_joined__gte=since).count(),
                "free": plan_counts.get("free", 0),
                "pro": plan_counts.get("pro", 0),
                "power": plan_counts.get("power", 0),
            },
            "ai": {
                "requests": usage.count(),
                "successful": successful.count(),
                "failed": usage.filter(status="failed").count(),
                "credits_consumed": usage.aggregate(total=Sum("cost_credits"))["total"] or 0,
            },
            "credits": {
                "issued": BillingTransaction.objects.filter(credits__gt=0).aggregate(total=Sum("credits"))["total"] or 0,
                "consumed": -(BillingTransaction.objects.filter(credits__lt=0).aggregate(total=Sum("credits"))["total"] or 0),
                "refunded": BillingTransaction.objects.filter(transaction_type="refund").aggregate(total=Sum("credits"))["total"] or 0,
                "outstanding": users.filter(is_superuser=False).aggregate(total=Sum("credits"))["total"] or 0,
            },
            "revenue": {"paise": revenue, "inr": revenue / 100},
            "resources": {
                "projects": Project.objects.count(),
                "documents": Document.objects.count(),
                "failed_documents": Document.objects.filter(status="Failed").count(),
                "workflow_runs": WorkflowRun.objects.count(),
            },
        })


class AdminUserListView(AdminBase, ListCreateAPIView):
    serializer_class = AdminUserSerializer

    def get_serializer_class(self):
        return AdminUserCreateSerializer if self.request.method == "POST" else AdminUserSerializer

    def perform_create(self, serializer):
        user = serializer.save()
        log_action(user=self.request.user, action="admin.user.created", target=user, metadata={"plan": user.plan}, request=self.request)

    def get_queryset(self):
        queryset = User.objects.annotate(ai_usage=Count("ai_usage_logs")).order_by("-date_joined")
        search = self.request.query_params.get("search")
        plan = self.request.query_params.get("plan")
        active = self.request.query_params.get("active")
        if search:
            queryset = queryset.filter(Q(email__icontains=search) | Q(name__icontains=search))
        if plan:
            queryset = queryset.filter(plan=plan)
        if active in {"true", "false"}:
            queryset = queryset.filter(is_active=active == "true")
        return queryset


class AdminUserDetailView(AdminBase, APIView):
    def get(self, request, user_id):
        user = User.objects.filter(pk=user_id).annotate(ai_usage=Count("ai_usage_logs")).first()
        if user is None:
            return Response({"detail": "User not found."}, status=404)
        return Response({
            "user": AdminUserSerializer(user).data,
            "projects": user.projects.count(),
            "documents": user.documents.count(),
            "transactions": AdminTransactionSerializer(user.billing_transactions.all()[:20], many=True).data,
            "usage": AdminUsageSerializer(user.ai_usage_logs.all()[:20], many=True).data,
        })

    def patch(self, request, user_id):
        user = User.objects.filter(pk=user_id).first()
        if user is None:
            return Response({"detail": "User not found."}, status=404)
        if user.is_superuser and user.id != request.user.id:
            return Response({"detail": "Superuser accounts cannot be modified here."}, status=403)
        allowed = {key: request.data[key] for key in ("name", "plan", "credit_limit", "is_active") if key in request.data}
        if "plan" in allowed and allowed["plan"] not in {"free", "pro", "power"}:
            return Response({"detail": "Invalid plan."}, status=400)
        if "credit_limit" in allowed:
            try:
                allowed["credit_limit"] = int(allowed["credit_limit"])
            except (TypeError, ValueError):
                return Response({"detail": "Credit limit must be an integer."}, status=400)
            if allowed["credit_limit"] < 0:
                return Response({"detail": "Credit limit cannot be negative."}, status=400)
        User.objects.filter(pk=user.pk).update(**allowed, updated_at=timezone.now())
        user.refresh_from_db()
        log_action(user=request.user, action="admin.user.updated", target=user, metadata={"fields": list(allowed)}, request=request)
        return Response({"user": AdminUserSerializer(user).data})


class AdminBillingView(AdminBase, ListAPIView):
    serializer_class = AdminTransactionSerializer

    def get_queryset(self):
        queryset = BillingTransaction.objects.select_related("user", "plan").order_by("-created_at")
        if self.request.query_params.get("status"):
            queryset = queryset.filter(status=self.request.query_params["status"])
        if self.request.query_params.get("plan"):
            queryset = queryset.filter(plan_id=self.request.query_params["plan"])
        return queryset

    def list(self, request, *args, **kwargs):
        response = super().list(request, *args, **kwargs)
        page = response.data
        response.data = {"summary": {
            "revenue_paise": BillingTransaction.objects.filter(status="completed", amount_paise__gt=0).aggregate(total=Sum("amount_paise"))["total"] or 0,
            "successful": BillingTransaction.objects.filter(status="completed", amount_paise__gt=0).count(),
            "failed": PaymentOrder.objects.filter(status="failed").count(),
            "pending": PaymentOrder.objects.filter(status="pending").count(),
        }, "results": page}
        return response


class AdminCreditsView(AdminBase, ListAPIView):
    serializer_class = AdminCreditLedgerSerializer

    def get_queryset(self):
        queryset = CreditLedger.objects.select_related("user").order_by("-created_at")
        user_id = self.request.query_params.get("user")
        if user_id:
            queryset = queryset.filter(user_id=user_id)
        return queryset


class AdminUsageView(AdminBase, ListAPIView):
    serializer_class = AdminUsageSerializer

    def get_queryset(self):
        queryset = AIUsageLog.objects.select_related("user").order_by("-created_at")
        feature = self.request.query_params.get("feature")
        provider = self.request.query_params.get("provider")
        if feature:
            queryset = queryset.filter(feature=feature)
        if provider:
            queryset = queryset.filter(provider=provider)
        return queryset


class AdminJobsView(AdminBase, ListAPIView):
    def get(self, request, *args, **kwargs):
        runs = WorkflowRun.objects.select_related("workflow", "workflow__owner").all()[:100]
        return Response({"results": [{
            "id": str(run.id),
            "user": run.workflow.owner.email,
            "feature": "workflow",
            "provider": None,
            "status": run.status,
            "created": run.started_at,
            "completed": run.finished_at,
            "error": run.result.get("error") if isinstance(run.result, dict) else None,
        } for run in runs]})


class AdminProvidersView(AdminBase, APIView):
    def get(self, request):
        return Response({"results": provider_rows(AIUsageLog.objects.all()), "routing": ROUTING})


class AdminProjectsView(AdminBase, APIView):
    def get(self, request):
        return Response({
            "summary": {"projects": Project.objects.count(), "documents": Document.objects.count(), "failed_documents": Document.objects.filter(status="Failed").count()},
            "results": list(Project.objects.select_related("owner").values("id", "name", "owner__email", "created_at", "updated_at")[:100]),
        })


class AdminSystemHealthView(AdminBase, APIView):
    def get(self, request):
        checks = {"django": "online", "postgresql": "offline", "redis": "unknown", "celery": "unknown", "fastapi": "unknown"}
        try:
            connection.ensure_connection()
            checks["postgresql"] = "online"
        except Exception:
            pass
        return Response({"checked_at": timezone.now(), "services": checks})


class AdminSettingsView(AdminBase, APIView):
    def get(self, request):
        plans = Plan.objects.order_by("id")
        return Response({
            "plans": [{"id": plan.id, "name": plan.name, "price": plan.price_display, "amount_paise": plan.amount_paise, "credit_allowance": plan.credit_allowance} for plan in plans],
            "credit_costs": getattr(settings, "AI_CREDIT_COSTS", {}),
            "provider_pricing": list(ProviderPricing.objects.filter(enabled=True).values("provider", "model", "unit", "rate", "currency")),
        })

    def patch(self, request):
        updates = request.data.get("plans", {})
        changed = []
        for plan_id, values in updates.items():
            plan = Plan.objects.filter(id=plan_id).first()
            if plan is None:
                return Response({"detail": f"Unknown plan: {plan_id}"}, status=400)
            allowed = {}
            for key in ("price_display", "amount_paise", "credit_allowance"):
                if key in values:
                    value = values[key]
                    if key != "price_display" and (not isinstance(value, int) or value < 0):
                        return Response({"detail": f"Invalid {key} for {plan_id}."}, status=400)
                    allowed[key] = value
            if allowed:
                Plan.objects.filter(pk=plan_id).update(**allowed)
                changed.append(plan_id)
        if changed:
            log_action(user=request.user, action="admin.settings.changed", metadata={"plans": changed}, request=request)
        pricing_updates = request.data.get("provider_pricing", [])
        for values in pricing_updates:
            rate = values.get("rate")
            if rate is not None and (not isinstance(rate, (int, float)) or rate < 0):
                return Response({"detail": "Provider pricing rate must be non-negative."}, status=400)
            ProviderPricing.objects.update_or_create(
                provider=values.get("provider", ""), model=values.get("model", "*"), unit=values.get("unit", "request"),
                defaults={"rate": rate, "currency": values.get("currency", "USD"), "enabled": values.get("enabled", True)},
            )
        if pricing_updates:
            log_action(user=request.user, action="admin.provider_pricing.changed", metadata={"count": len(pricing_updates)}, request=request)
        return self.get(request)


class AdminAuditView(AdminBase, ListAPIView):
    serializer_class = AdminAuditSerializer

    def get_queryset(self):
        queryset = AuditLog.objects.select_related("user").order_by("-created_at")
        if self.request.query_params.get("action"):
            queryset = queryset.filter(action=self.request.query_params["action"])
        if self.request.query_params.get("admin"):
            queryset = queryset.filter(user_id=self.request.query_params["admin"])
        return queryset


class AdminAICostsView(AdminBase, APIView):
    def get(self, request):
        usage = AIUsageLog.objects.all()
        priced = usage.filter(estimated_provider_cost__isnull=False)
        by_provider = list(priced.values("provider").annotate(cost=Sum("estimated_provider_cost"), requests=Count("id")))
        by_feature = list(priced.values("feature").annotate(cost=Sum("estimated_provider_cost"), requests=Count("id")))
        by_model = list(priced.values("provider", "model").annotate(cost=Sum("estimated_provider_cost"), requests=Count("id")))
        for rows in (by_provider, by_feature, by_model):
            for row in rows:
                row["cost"] = str(row["cost"]) if row["cost"] is not None else None
        totals = priced.aggregate(total=Sum("estimated_provider_cost"))["total"]
        today = priced.filter(created_at__date=timezone.localdate()).aggregate(total=Sum("estimated_provider_cost"))["total"]
        month = priced.filter(created_at__month=timezone.now().month, created_at__year=timezone.now().year).aggregate(total=Sum("estimated_provider_cost"))["total"]
        return Response({
            "total_cost": str(totals) if totals is not None else None,
            "cost_today": str(today) if today is not None else None,
            "cost_this_month": str(month) if month is not None else None,
            "by_provider": by_provider,
            "by_feature": by_feature,
            "by_model": by_model,
            "pricing": list(ProviderPricing.objects.filter(enabled=True).values("provider", "model", "unit", "rate", "currency")),
        })


class AdminCreditEconomicsView(AdminBase, APIView):
    def get(self, request):
        costs = getattr(settings, "AI_CREDIT_COSTS", {})
        return Response({"features": [{"feature": feature, "credits": value if value > 0 else None, "configured": value > 0} for feature, value in costs.items()]})

    def patch(self, request):
        costs = request.data.get("costs", {})
        invalid = [key for key, value in costs.items() if key not in getattr(settings, "AI_CREDIT_COSTS", {}) or not isinstance(value, int) or value < 0]
        if invalid:
            return Response({"detail": f"Invalid credit costs: {invalid}"}, status=400)
        return Response({"detail": "Credit costs are environment-configured and require deployment configuration changes."}, status=409)


class AdminAIRequestsView(AdminBase, ListAPIView):
    serializer_class = AdminUsageSerializer

    def get_queryset(self):
        queryset = AIUsageLog.objects.select_related("user").order_by("-created_at")
        for field in ("provider", "feature", "model", "status"):
            if self.request.query_params.get(field):
                queryset = queryset.filter(**{field: self.request.query_params[field]})
        return queryset


class AdminProviderErrorsView(AdminBase, APIView):
    def get(self, request):
        rows = AIUsageLog.objects.filter(status="failed").values("provider", "model", "feature").annotate(count=Count("id"), last_occurrence=Max("created_at")).order_by("-count")
        return Response({"results": list(rows)})


class AdminUserActionView(AdminBase, APIView):
    def post(self, request, user_id, action):
        target = User.objects.filter(pk=user_id).first()
        if target is None:
            return Response({"detail": "User not found."}, status=404)
        if target.is_superuser:
            return Response({"detail": "Superuser accounts cannot be modified here."}, status=403)
        if action == "activate":
            target.is_active = True
        elif action == "suspend":
            target.is_active = False
        elif action == "bonus":
            from apps.credits.services import CreditService
            amount = int(request.data.get("amount", 0))
            CreditService.add_credits(target, amount, "Admin bonus credits", reference=f"admin-bonus:{request.user.id}:{target.id}:{timezone.now().timestamp()}")
        else:
            return Response({"detail": "Unknown action."}, status=400)
        if action in {"activate", "suspend"}:
            target.save(update_fields=["is_active", "updated_at"])
        log_action(user=request.user, action=f"admin.user.{action}", target=target, metadata={"amount": request.data.get("amount")}, request=request)
        return Response({"status": "ok"})
