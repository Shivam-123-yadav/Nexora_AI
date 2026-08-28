import pytest

from app.agents.manager import AGENT_REGISTRY, agent_manager
from app.core.exceptions import ValidationFailedError
from app.core.constants import AGENT_IDS


def test_all_expected_agents_are_registered():
    assert set(AGENT_REGISTRY.keys()) == set(AGENT_IDS)


def test_unknown_agent_id_raises():
    with pytest.raises(ValidationFailedError):
        agent_manager.get("not-a-real-agent")
