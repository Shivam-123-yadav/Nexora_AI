from datetime import datetime, timedelta
from decimal import Decimal
import csv

from django.db.models import Count, Max, Q, Sum
from django.db.models.functions import TruncDate
from django.http import HttpResponse
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.ai_usage.models import AIUsageLog, FEATURE_CHOICES
from apps.audit.models import AuditLog
from apps.billing.models import BillingTransaction
from apps.users.models import User
from .views import AdminBase


def date_window(request):
    now = timezone.now()
    value = request.query_params.get("range", "30d")
    if value == "today":
        start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        end = now
    elif value == "7d":
        start, end = now - timedelta(days=7), now
    elif value == "month":
        start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        end = now
    elif value == "last_month":
        first = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        end, start = first, (first - timedelta(days=1)).replace(day=1)
    elif value == "custom":
        try:
            start = timezone.make_aware(datetime.fromisoformat(request.query_params["start"]))
            end = timezone.make_aware(datetime.fromisoformat(request.query_params["end"])) + timedelta(days=1)
        except (KeyError, TypeError, ValueError):
            start, end = now - timedelta(days=30), now
    else:
        start, end = now - timedelta(days=30), now
    return start, end


def money(value):
    return float(value or 0)


def usage_window(start, end):
    return AIUsageLog.objects.filter(created_at__gte=start, created_at__lt=end)


class AdminAnalyticsOverviewView(AdminBase, APIView):
    def get(self, request):
        start, end = date_window(request)
        usage = usage_window(start, end)
        previous_start = start - (end - start)
        previous = usage_window(previous_start, start)
        users = User.objects.all()
        active = usage.values("user_id").distinct().count()
        daily = usage.filter(created_at__date=timezone.localdate()).values("user_id").distinct().count()
        monthly = usage.filter(created_at__gte=timezone.now() - timedelta(days=30)).values("user_id").distinct().count()
        revenue = BillingTransaction.objects.filter(created_at__gte=start, created_at__lt=end, status="completed").aggregate(total=Sum("amount_paise"))["total"] or 0
        cost = usage.aggregate(total=Sum("estimated_provider_cost"))["total"]
        consumed = usage.aggregate(total=Sum("cost_credits"))["total"] or 0
        return Response({
            "range": request.query_params.get("range", "30d"),
            "users": {"total": users.count(), "new": users.filter(date_joined__gte=start, date_joined__lt=end).count(), "active": active, "dau": daily, "mau": monthly},
            "ai": {"requests": usage.count(), "credits_consumed": consumed, "estimated_cost": money(cost), "success_rate": round(usage.filter(status="succeeded").count() * 100 / usage.count(), 2) if usage.exists() else None},
            "revenue": {"paise": revenue, "inr": revenue / 100},
            "estimated_gross_margin": None if cost is None else round(revenue / 100 - money(cost), 2),
            "previous_period": {"requests": previous.count(), "active_users": previous.values("user_id").distinct().count()},
        })


class AdminAnalyticsUsersView(AdminBase, APIView):
    def get(self, request):
        start, end = date_window(request)
        period = end - start
        previous_start = start - period
        usage = usage_window(start, end)
        previous_users = set(usage_window(previous_start, start).values_list("user_id", flat=True))
        daily = list(User.objects.filter(date_joined__gte=start, date_joined__lt=end).annotate(day=TruncDate("date_joined")).values("day").annotate(users=Count("id")).order_by("day"))
        active = set(usage.values_list("user_id", flat=True))
        returning = len(active & previous_users)
        previous_new = User.objects.filter(date_joined__gte=previous_start, date_joined__lt=start).count()
        current_new = sum(row["users"] for row in daily)
        return Response({"daily": daily, "new_users": current_new, "active_users": len(active), "returning_users": returning, "growth_percent": None if not previous_new else round((current_new - previous_new) * 100 / previous_new, 2), "previous_new_users": previous_new})


class AdminAnalyticsFeaturesView(AdminBase, APIView):
    def get(self, request):
        start, end = date_window(request)
        queryset = usage_window(start, end)
        rows = []
        for feature, label in FEATURE_CHOICES:
            data = queryset.filter(feature=feature).aggregate(requests=Count("id"), users=Count("user", distinct=True), credits=Sum("cost_credits"), cost=Sum("estimated_provider_cost"))
            requests = data["requests"] or 0
            rows.append({"feature": feature, "label": label, "requests": requests, "unique_users": data["users"] or 0, "credits_consumed": data["credits"] or 0, "success_rate": None if not requests else round(queryset.filter(feature=feature, status="succeeded").count() * 100 / requests, 2), "estimated_cost": money(data["cost"]) if data["cost"] is not None else None})
        return Response({"features": rows})


class AdminAnalyticsEngagementView(AdminBase, APIView):
    def get(self, request):
        start, end = date_window(request)
        usage = usage_window(start, end)
        dau = list(usage.annotate(day=TruncDate("created_at")).values("day").annotate(users=Count("user", distinct=True)).order_by("day"))
        day_users = usage.values("user_id").distinct().count()
        mau = usage_window(max(start, end - timedelta(days=30)), end).values("user_id").distinct().count()
        credits = usage.aggregate(total=Sum("cost_credits"))["total"] or 0
        return Response({"dau": dau, "wau": usage_window(max(start, end - timedelta(days=7)), end).values("user_id").distinct().count(), "mau": mau, "average_requests_per_active_user": None if not day_users else round(usage.count() / day_users, 2), "average_credits_per_active_user": None if not day_users else round(credits / day_users, 2), "stickiness_percent": None if not mau else round(day_users * 100 / mau, 2), "estimated": True})


class AdminAnalyticsRetentionView(AdminBase, APIView):
    def get(self, request):
        start, end = date_window(request)
        cohorts = []
        for cohort in User.objects.filter(date_joined__gte=start, date_joined__lt=end).annotate(day=TruncDate("date_joined")).values("day").annotate(users=Count("id")).order_by("day"):
            cohort_start = timezone.make_aware(datetime.combine(cohort["day"], datetime.min.time()))
            ids = User.objects.filter(date_joined__date=cohort["day"]).values_list("id", flat=True)
            row = {"signup_cohort": cohort["day"], "users": cohort["users"]}
            for days in (1, 7, 14, 30):
                retained = usage_window(cohort_start + timedelta(days=days), cohort_start + timedelta(days=days + 1)).filter(user_id__in=ids).values("user_id").distinct().count()
                row[f"day_{days}"] = {"retained_users": retained, "retention_percent": round(retained * 100 / cohort["users"], 2) if cohort["users"] else None}
            cohorts.append(row)
        return Response({"cohorts": cohorts, "sufficient_history": bool(cohorts)})


class AdminAnalyticsConversionView(AdminBase, APIView):
    def get(self, request):
        start, end = date_window(request)
        users = User.objects.filter(date_joined__lt=end)
        free = users.filter(plan="free").count()
        pro = users.filter(plan="pro").count()
        power = users.filter(plan="power").count()
        paid = pro + power
        return Response({"total_free_users": free, "total_pro_users": pro, "total_power_users": power, "paid_users": paid, "free_to_pro_conversions": pro, "free_to_power_conversions": power, "conversion_rate": None if not users.count() else round(paid * 100 / users.count(), 2), "trend": []})


class AdminAnalyticsPlansView(AdminBase, APIView):
    def get(self, request):
        start, end = date_window(request)
        rows = []
        for plan in ("free", "pro", "power"):
            plan_users = User.objects.filter(plan=plan)
            usage = usage_window(start, end).filter(user__plan=plan)
            cost = usage.aggregate(total=Sum("estimated_provider_cost"))["total"]
            revenue = BillingTransaction.objects.filter(user__plan=plan, created_at__gte=start, created_at__lt=end, status="completed").aggregate(total=Sum("amount_paise"))["total"] or 0
            count = plan_users.count()
            credits = usage.aggregate(total=Sum("cost_credits"))["total"] or 0
            rows.append({"plan": plan, "users": count, "revenue_paise": revenue, "credits_consumed": credits, "average_usage_per_user": None if not count else round(usage.count() / count, 2), "estimated_ai_cost_per_user": None if cost is None or not count else round(money(cost) / count, 4), "estimated_margin_per_user": None if cost is None or not count else round(revenue / 100 / count - money(cost) / count, 4)})
        return Response({"plans": rows})


class AdminAnalyticsFunnelView(AdminBase, APIView):
    def get(self, request):
        start, end = date_window(request)
        signup = set(User.objects.filter(date_joined__gte=start, date_joined__lt=end).values_list("id", flat=True))
        login = set(AuditLog.objects.filter(action="auth.login", created_at__gte=start, created_at__lt=end).values_list("user_id", flat=True))
        requests = set(usage_window(start, end).values_list("user_id", flat=True))
        success = set(usage_window(start, end).filter(status="succeeded").values_list("user_id", flat=True))
        stages = [("signup", signup), ("first_login", signup & login), ("first_ai_request", signup & requests), ("first_successful_generation", signup & success)]
        first = len(signup)
        return Response({"stages": [{"stage": name, "users": len(ids), "conversion_percent": None if not first else round(len(ids) * 100 / first, 2), "drop_off_percent": None if not first else round((first - len(ids)) * 100 / first, 2)} for name, ids in stages], "available_stages": [name for name, _ in stages]})


class AdminAnalyticsPowerUsersView(AdminBase, APIView):
    def get(self, request):
        start, end = date_window(request)
        rows = usage_window(start, end).values("user_id", "user__email", "user__plan").annotate(requests=Count("id"), credits=Sum("cost_credits"), active_days=Count(TruncDate("created_at"), distinct=True)).order_by("-requests")[:100]
        return Response({"users": [{"user": row["user__email"], "plan": row["user__plan"], "requests": row["requests"], "credits_consumed": row["credits"] or 0, "active_days": row["active_days"], "features_used": list(usage_window(start, end).filter(user_id=row["user_id"]).values_list("feature", flat=True).distinct())} for row in rows]})


class AdminAnalyticsAtRiskView(AdminBase, APIView):
    def get(self, request):
        start, end = date_window(request)
        cutoff = end - timedelta(days=14)
        users = User.objects.filter(is_superuser=False).annotate(last_activity=Max("ai_usage_logs__created_at"), previous_usage=Count("ai_usage_logs"))
        rows = []
        for user in users.filter(previous_usage__gt=0).filter(Q(last_activity__lt=cutoff) | Q(last_activity__isnull=True))[:100]:
            rows.append({"user": user.email, "last_active": user.last_activity, "plan": user.plan, "previous_usage": user.previous_usage, "risk_reason": "Previously active but no recent activity"})
        return Response({"label": "Rule-based retention signals", "users": rows})


class AdminAnalyticsInsightsView(AdminBase, APIView):
    def get(self, request):
        start, end = date_window(request)
        rows = list(usage_window(start, end).values("feature").annotate(credits=Sum("cost_credits"), requests=Count("id")).order_by("-credits"))
        insights = []
        if rows:
            insights.append({"text": f"{rows[0]['feature'].title()} is consuming the most credits.", "basis": "Recorded AI usage credits"})
        conversion = User.objects.filter(plan__in=("pro", "power")).count()
        total = User.objects.count()
        if total:
            insights.append({"text": f"Free to paid conversion is {conversion * 100 / total:.1f}%.", "basis": "Current user plan distribution"})
        return Response({"insights": insights})


class AdminAnalyticsExportView(AdminBase, APIView):
    def get(self, request):
        start, end = date_window(request)
        export = request.query_params.get("export", "users")
        response = HttpResponse(content_type="text/csv")
        response["Content-Disposition"] = f'attachment; filename="nexora-{export}.csv"'
        writer = csv.writer(response)
        if export == "features":
            writer.writerow(["feature", "requests", "unique_users", "credits_consumed", "estimated_cost"])
            for row in usage_window(start, end).values("feature").annotate(requests=Count("id"), unique_users=Count("user", distinct=True), credits=Sum("cost_credits"), cost=Sum("estimated_provider_cost")):
                writer.writerow([row["feature"], row["requests"], row["unique_users"], row["credits"] or 0, row["cost"] or "N/A"])
        elif export == "ai-usage":
            writer.writerow(["feature", "provider", "status", "credits", "estimated_cost", "created_at"])
            for row in usage_window(start, end).values("feature", "provider", "status", "cost_credits", "estimated_provider_cost", "created_at"):
                writer.writerow([row["feature"], row["provider"], row["status"], row["cost_credits"], row["estimated_provider_cost"] or "N/A", row["created_at"]])
        else:
            writer.writerow(["id", "plan", "date_joined", "last_login", "is_active"])
            for row in User.objects.values("id", "plan", "date_joined", "last_login", "is_active"):
                writer.writerow([row["id"], row["plan"], row["date_joined"], row["last_login"], row["is_active"]])
        return response
