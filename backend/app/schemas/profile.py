import re
from enum import StrEnum
from typing import Annotated, Self
from urllib.parse import urlparse

from pydantic import AfterValidator, BeforeValidator, Field, model_validator

from app.schemas.base import CamelModel

MONTH_PATTERN = r"^\d{4}-(0[1-9]|1[0-2])$"
YEAR_PATTERN = r"^\d{4}$"
MAX_LIST_ITEMS = 50
MAX_ITEM_LENGTH = 100
MAX_URL_LENGTH = 500


class WorkMode(StrEnum):
    REMOTE = "remote"
    HYBRID = "hybrid"
    ONSITE = "onsite"


def blank_to_none(value: object) -> object:
    if isinstance(value, str) and not value.strip():
        return None
    return value


def ensure_month(value: str | None) -> str | None:
    if value is not None and not re.fullmatch(MONTH_PATTERN, value):
        message = "must use the YYYY-MM format"
        raise ValueError(message)
    return value


def ensure_http_url(value: str | None) -> str | None:
    if value is None:
        return None
    if len(value) > MAX_URL_LENGTH:
        message = f"must be {MAX_URL_LENGTH} characters or fewer"
        raise ValueError(message)
    parsed = urlparse(value)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        message = "must be a full http or https link"
        raise ValueError(message)
    return value


def clean_items(values: list[str]) -> list[str]:
    cleaned: list[str] = []
    seen: set[str] = set()
    for value in values:
        item = value.strip()
        if len(item) > MAX_ITEM_LENGTH:
            message = f"items must be {MAX_ITEM_LENGTH} characters or fewer"
            raise ValueError(message)
        if item and item.lower() not in seen:
            seen.add(item.lower())
            cleaned.append(item)
    if not cleaned:
        message = "at least one non-empty item is required"
        raise ValueError(message)
    return cleaned


OptionalUrl = Annotated[
    str | None,
    BeforeValidator(blank_to_none),
    AfterValidator(ensure_http_url),
]

OptionalMonth = Annotated[
    str | None,
    BeforeValidator(blank_to_none),
    AfterValidator(ensure_month),
]

CleanList = Annotated[
    list[str],
    Field(min_length=1, max_length=MAX_LIST_ITEMS),
    AfterValidator(clean_items),
]


class Experience(CamelModel):
    company: str = Field(min_length=1, max_length=120)
    title: str = Field(min_length=1, max_length=120)
    start_date: str = Field(pattern=MONTH_PATTERN)
    end_date: OptionalMonth = None
    is_current: bool = False
    description: str = Field(default="", max_length=1000)

    @model_validator(mode="after")
    def normalize_dates(self) -> Self:
        if self.is_current:
            self.end_date = None
        elif self.end_date is None:
            message = "end_date is required unless the role is current"
            raise ValueError(message)
        return self


class Education(CamelModel):
    institution: str = Field(min_length=1, max_length=160)
    degree: str = Field(min_length=1, max_length=120)
    field_of_study: str = Field(min_length=1, max_length=120)
    start_year: str = Field(pattern=YEAR_PATTERN)
    end_year: str = Field(pattern=YEAR_PATTERN)


def blank_or_pattern(value: str, pattern: str) -> str:
    value = value.strip()
    return value if not value or re.fullmatch(pattern, value) else ""


def blank_or_http_url(value: str) -> str:
    value = value.strip()
    host = value.split("/", 1)[0]
    if value and not value.startswith(("http://", "https://")) and "." in host:
        value = f"https://{value}"
    if value:
        ensure_http_url(value)
    return value


def clean_optional_items(values: list[str]) -> list[str]:
    return clean_items(values) if values else []


OptionalAnalysisMonth = Annotated[
    str, AfterValidator(lambda value: blank_or_pattern(value, MONTH_PATTERN))
]
OptionalAnalysisYear = Annotated[
    str, AfterValidator(lambda value: blank_or_pattern(value, YEAR_PATTERN))
]
OptionalAnalysisUrl = Annotated[str, AfterValidator(blank_or_http_url)]
AnalysisList = Annotated[list[str], AfterValidator(clean_optional_items)]


class ResumeAnalysisExperience(CamelModel):
    company: str = Field(default="", max_length=120)
    title: str = Field(default="", max_length=120)
    start_date: OptionalAnalysisMonth = ""
    end_date: OptionalAnalysisMonth = ""
    is_current: bool = False
    description: str = Field(default="", max_length=1000)


class ResumeAnalysisEducation(CamelModel):
    institution: str = Field(default="", max_length=160)
    degree: str = Field(default="", max_length=120)
    field_of_study: str = Field(default="", max_length=120)
    start_year: OptionalAnalysisYear = ""
    end_year: OptionalAnalysisYear = ""


class ResumeAnalysis(CamelModel):
    full_name: str = Field(default="", max_length=120)
    phone: str = Field(default="", max_length=30)
    location: str = Field(default="", max_length=120)
    headline: str = Field(default="", max_length=160)
    linkedin_url: OptionalAnalysisUrl = ""
    portfolio_url: OptionalAnalysisUrl = ""
    experiences: list[ResumeAnalysisExperience] = Field(
        default_factory=list, max_length=20
    )
    education: list[ResumeAnalysisEducation] = Field(
        default_factory=list, max_length=20
    )
    skills: AnalysisList = Field(default_factory=list, max_length=MAX_LIST_ITEMS)
    desired_roles: AnalysisList = Field(default_factory=list, max_length=MAX_LIST_ITEMS)
    preferred_locations: AnalysisList = Field(
        default_factory=list, max_length=MAX_LIST_ITEMS
    )
    work_modes: list[WorkMode] = Field(default_factory=list, max_length=len(WorkMode))


class ProfileIn(CamelModel):
    full_name: str = Field(min_length=1, max_length=120)
    phone: str = Field(min_length=5, max_length=30)
    location: str = Field(min_length=1, max_length=120)
    headline: str = Field(min_length=1, max_length=160)
    linkedin_url: OptionalUrl = None
    portfolio_url: OptionalUrl = None
    experiences: list[Experience] = Field(default_factory=list, max_length=20)
    education: list[Education] = Field(default_factory=list, max_length=20)
    skills: CleanList
    desired_roles: CleanList
    preferred_locations: CleanList
    work_modes: list[WorkMode] = Field(min_length=1, max_length=len(WorkMode))


class ProfileOut(ProfileIn):
    resume_file_name: str | None = None
