from app.schemas.profile import ResumeAnalysis
from app.services.llm.base import LLMClient
from app.services.resume import ResumeUpload, UnreadableResumeError, extract_resume_text
from app.services.resume_prompts import RESUME_ANALYSIS_PROMPT


async def analyze_resume(
    llm: LLMClient, upload: ResumeUpload, max_bytes: int
) -> ResumeAnalysis:
    text = await extract_resume_text(upload, max_bytes)
    result = await llm.generate_structured(
        RESUME_ANALYSIS_PROMPT,
        f"<cv_text>\n{text}\n</cv_text>",
        ResumeAnalysis,
    )
    if not any(
        (
            result.full_name,
            result.phone,
            result.location,
            result.headline,
            result.linkedin_url,
            result.portfolio_url,
            result.experiences,
            result.education,
            result.skills,
        )
    ):
        message = "No usable profile details were found in the CV"
        raise UnreadableResumeError(message)
    return result
