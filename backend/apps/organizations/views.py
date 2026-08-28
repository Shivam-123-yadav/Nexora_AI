from django.shortcuts import get_object_or_404
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.users.models import User

from .models import Organization
from .permissions import IsOrgAdmin
from .serializers import InviteMemberSerializer, MembershipSerializer, OrganizationSerializer
from .services import create_organization_with_owner, invite_member


class OrganizationViewSet(viewsets.ModelViewSet):
    serializer_class = OrganizationSerializer
    permission_classes = [IsAuthenticated, IsOrgAdmin]

    def get_queryset(self):
        return Organization.objects.filter(memberships__user=self.request.user).distinct()

    def perform_create(self, serializer):
        org = create_organization_with_owner(name=serializer.validated_data["name"], owner=self.request.user)
        serializer.instance = org

    @action(detail=True, methods=["get"], url_path="members")
    def members(self, request, pk=None):
        org = get_object_or_404(self.get_queryset(), pk=pk)
        return Response(MembershipSerializer(org.memberships.select_related("user"), many=True).data)

    @action(detail=True, methods=["post"], url_path="invite")
    def invite(self, request, pk=None):
        org = get_object_or_404(self.get_queryset(), pk=pk)
        serializer = InviteMemberSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = get_object_or_404(User, email=serializer.validated_data["email"])
        membership = invite_member(org, user, role=serializer.validated_data["role"])
        return Response(MembershipSerializer(membership).data, status=201)
