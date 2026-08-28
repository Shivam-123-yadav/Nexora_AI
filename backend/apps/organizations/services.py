from django.db import transaction

from common.constants import MEMBERSHIP_MEMBER, MEMBERSHIP_OWNER

from .models import Membership, Organization


@transaction.atomic
def create_organization_with_owner(name: str, owner) -> Organization:
    org = Organization.objects.create(name=name, owner=owner)
    Membership.objects.create(organization=org, user=owner, role=MEMBERSHIP_OWNER)
    return org


def invite_member(org: Organization, user, role: str = MEMBERSHIP_MEMBER) -> Membership:
    membership, _ = Membership.objects.get_or_create(organization=org, user=user, defaults={"role": role})
    return membership
