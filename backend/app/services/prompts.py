from datetime import datetime, timedelta, timezone

from app.models import Profile

BASE_PROMPT = (
    "You are SwiftIT, an assistant that helps people prepare job applications. "
    "Give practical, honest advice on resumes, cover letters, interviews and "
    "job search strategy. Ask a clarifying question when you need details you do "
    "not have. Never invent facts about the person's background."
)
LAGOS_TIMEZONE = timezone(timedelta(hours=1), "Africa/Lagos")


def build_system_prompt(profile: Profile | None) -> str:
    current_time = datetime.now(LAGOS_TIMEZONE).isoformat(timespec="minutes")
    time_context = (
        f"Current date and time: {current_time} (Africa/Lagos). "
        "Use this as the current "
        "date/time when evaluating dates. Do not invent or assume a different "
        "current date."
    )
    if profile is None:
        return f"{BASE_PROMPT}\n\n{time_context}"
    roles = [f"{item['title']} at {item['company']}" for item in profile.experiences]
    lines = [
        f"Name: {profile.full_name}",
        f"Headline: {profile.headline}",
        f"Location: {profile.location}",
        f"Skills: {', '.join(profile.skills)}",
        f"Roles wanted: {', '.join(profile.desired_roles)}",
        f"Preferred locations: {', '.join(profile.preferred_locations)}",
        f"Work modes: {', '.join(profile.work_modes)}",
    ]
    if roles:
        lines.append(f"Experience: {'; '.join(roles)}")
    return (
        f"{BASE_PROMPT}\n\n{time_context}\n\n"
        "The person you are helping:\n"
        + "\n".join(lines)
    )
