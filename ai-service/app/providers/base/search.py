from abc import ABC, abstractmethod
from dataclasses import dataclass, field


@dataclass
class SearchResultItem:
    title: str
    url: str
    snippet: str = ""


@dataclass
class SearchResult:
    items: list[SearchResultItem]
    provider: str
    raw: dict = field(default_factory=dict)


class BaseSearchProvider(ABC):
    name: str = "base"

    @abstractmethod
    async def search(self, query: str, max_results: int = 5, **kwargs) -> SearchResult:
        raise NotImplementedError
