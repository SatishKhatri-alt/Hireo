from __future__ import annotations
import httpx
import uuid
from backend.utils.setting import Settings

settings = Settings()


async def trigger_n8n_distribution(
    job_id: uuid.UUID,
    platform_posts: dict[str, str],
    posting_config: dict,
    platform_images: dict[str, str] | None = None,
) -> dict:
    """
    Fire a webhook to n8n with:
    - platform_list: boolean flags for which platforms to post on
    - posts: content + image_prompt per enabled platform
    - callback_url: where n8n sends results back

    n8n_webhook_url and api_base_url are read from Settings (configurable via .env).
    """
    ALL_PLATFORMS = ["linkedin", "discord", "twitter", "facebook", "instagram", "reddit", "telegram"]

    platform_settings = posting_config.get("platform_settings", {})
    images = platform_images or {}

    # Boolean routing flags for n8n
    platform_list = {p: (p in platform_posts) for p in ALL_PLATFORMS}

    # Per-platform content payload
    posts = {}
    for platform, content in platform_posts.items():
        plat_cfg = platform_settings.get(platform, {})
        posts[platform] = {
            "content":        content,
            "image_prompt":   images.get(platform, ""),
            "schedule":       plat_cfg.get("schedule", "immediate"),
            "include_salary": plat_cfg.get("include_salary", False),
            "tone":           plat_cfg.get("tone", "professional"),
        }

    webhook_payload = {
        "job_id":        str(job_id),
        "platform_list": platform_list,
        "posts":         posts,
        "callback_url":  f"{settings.API_BASE_URL}/hiring-request/distribution-callback",
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(settings.N8N_WEBHOOK_URL, json=webhook_payload)
            response.raise_for_status()
            return {"status": "triggered", "n8n_response": response.json()}

    except httpx.TimeoutException:
        return {"status": "timeout", "error": "n8n webhook timed out — posts queued"}

    except httpx.HTTPStatusError as e:
        return {"status": "failed", "error": f"n8n returned {e.response.status_code}"}

    except Exception as e:
        return {
            "status": "queued",
            "error": str(e),
            "note": "n8n not reachable — posts saved, can be retried manually",
        }



async def trigger_exam_invitation(
    candidate_id: uuid.UUID,
    job_id: uuid.UUID,
    candidate_name: str,
    candidate_email: str,
    role_title: str,
    company_name: str,
) -> dict:
    """
    Fire a webhook to n8n to send an exam invitation email to a shortlisted candidate.
    """
    exam_url = f"{settings.API_BASE_URL}/take-exam?candidate_id={candidate_id}&job_id={job_id}"

    title = f"Interview Invitation – {role_title} at {company_name}"

    message = (
        f"Dear {candidate_name},\n\n"
        f"Thank you for your interest in the {role_title} position at {company_name}. "
        f"After reviewing your application, we are happy to inform you that you have been "
        f"shortlisted for the next round of our hiring process.\n\n"
        f"We would like to invite you to visit our office for a technical assessment "
        f"and interview. Please find the details below:\n\n"
        f"Position: {role_title}\n"
        f"Date: Within the next 3 business days\n"
        f"Time: 10:00 AM – 12:00 PM\n"
        f"Location: {company_name} Office\n\n"
        f"What to Expect:\n"
        f"- A technical assessment to evaluate your skills\n"
        f"- A brief discussion with our hiring team\n\n"
        f"Please confirm your availability by replying to this email. "
        f"If the suggested time does not work for you, let us know and we will "
        f"arrange an alternative slot.\n\n"
        f"We look forward to meeting you.\n\n"
        f"Best regards,\n"
        f"{company_name} Hiring Team"
    )

    payload = {
        "type": "invitation",
        "candidate_id": str(candidate_id),
        "job_id": str(job_id),
        "candidate_name": candidate_name,
        "candidate_email": candidate_email,
        "role_title": role_title,
        "company_name": company_name,
        "exam_url": exam_url,
        "title": title,
        "message": message,
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(settings.N8N_EXAM_INVITE_WEBHOOK_URL, json=payload)
            response.raise_for_status()
            return {"status": "sent", "n8n_response": response.json()}
    except httpx.TimeoutException:
        return {"status": "timeout", "error": "n8n webhook timed out"}
    except httpx.HTTPStatusError as e:
        return {"status": "failed", "error": f"n8n returned {e.response.status_code}"}
    except Exception as e:
        return {"status": "queued", "error": str(e), "note": "n8n not reachable — invite not sent"}


async def trigger_selection_notification(
    candidate_id: uuid.UUID,
    job_id: uuid.UUID,
    candidate_name: str,
    candidate_email: str,
    role_title: str,
    company_name: str,
) -> dict:
    """
    Fire the same exam-invite webhook with type=selection to send offer email.
    """
    title = f"Congratulations! You've Been Selected for {role_title} at {company_name}"

    message = (
        f"Dear {candidate_name},\n\n"
        f"We are delighted to inform you that after a thorough evaluation process, "
        f"you have been selected for the {role_title} position at {company_name}.\n\n"
        f"Your performance throughout the interview process was impressive, and we believe "
        f"you will be a valuable addition to our team.\n\n"
        f"Next Steps:\n"
        f"- Our HR team will reach out to you shortly with the offer details\n"
        f"- Please keep an eye on your inbox for the official offer letter\n"
        f"- Feel free to reach out if you have any questions in the meantime\n\n"
        f"We are excited to have you on board and look forward to working with you.\n\n"
        f"Welcome to the team!\n\n"
        f"Best regards,\n"
        f"{company_name} Hiring Team"
    )

    payload = {
        "type": "selection",
        "candidate_id": str(candidate_id),
        "job_id": str(job_id),
        "candidate_name": candidate_name,
        "candidate_email": candidate_email,
        "role_title": role_title,
        "company_name": company_name,
        "title": title,
        "message": message,
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(settings.N8N_EXAM_INVITE_WEBHOOK_URL, json=payload)
            response.raise_for_status()
            return {"status": "sent", "n8n_response": response.json()}
    except httpx.TimeoutException:
        return {"status": "timeout", "error": "n8n webhook timed out"}
    except httpx.HTTPStatusError as e:
        return {"status": "failed", "error": f"n8n returned {e.response.status_code}"}
    except Exception as e:
        return {"status": "queued", "error": str(e), "note": "n8n not reachable — notification not sent"}


async def trigger_interview_invitation(
    candidate_id: uuid.UUID,
    job_id: uuid.UUID,
    candidate_name: str,
    candidate_email: str,
    role_title: str,
    company_name: str,
) -> dict:
    """
    Fire a webhook to n8n to send an interview invitation email when candidate scores > 50%.
    """
    title = f"Interview Invitation – {role_title} at {company_name}"

    message = (
        f"Dear {candidate_name},\n\n"
        f"Thank you for your interest in the {role_title} position at {company_name}. "
        f"After reviewing your application, we are pleased to inform you that you have been "
        f"selected for an interview.\n\n"
        f"Interview Details:\n"
        f"Position: {role_title}\n"
        f"Date: Within the next 5 business days\n"
        f"Time: To be confirmed\n"
        f"Location: {company_name} Office / Virtual\n\n"
        f"What to Expect:\n"
        f"- A discussion about your experience and qualifications\n"
        f"- Questions related to the role requirements\n"
        f"- An opportunity to ask questions about the position\n\n"
        f"Please confirm your availability by replying to this email. "
        f"If the suggested time does not work for you, let us know and we will "
        f"arrange an alternative slot.\n\n"
        f"We look forward to meeting you.\n\n"
        f"Best regards,\n"
        f"{company_name} Hiring Team"
    )

    payload = {
        "type": "interview_invitation",
        "candidate_id": str(candidate_id),
        "job_id": str(job_id),
        "candidate_name": candidate_name,
        "candidate_email": candidate_email,
        "role_title": role_title,
        "company_name": company_name,
        "title": title,
        "message": message,
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(settings.N8N_EXAM_INVITE_WEBHOOK_URL, json=payload)
            response.raise_for_status()
            return {"status": "sent", "n8n_response": response.json()}
    except httpx.TimeoutException:
        return {"status": "timeout", "error": "n8n webhook timed out"}
    except httpx.HTTPStatusError as e:
        return {"status": "failed", "error": f"n8n returned {e.response.status_code}"}
    except Exception as e:
        return {"status": "queued", "error": str(e), "note": "n8n not reachable — invite not sent"}