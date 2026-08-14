from __future__ import annotations
"""
Layer 2 — Candidate Service
Handles candidate application ingestion, resume text extraction, and pipeline orchestration.
"""
import base64
import uuid
import io
from sqlalchemy.orm import Session
from backend.db.models import CandidateProfile, CandidateScore, CandidateStatus, CandidateDecision
from backend.schema.candidate import CandidateApplicationCreate
from agent.graph.candidate_pipeline import run_candidate_pipeline


# ─────────────────────────────────────────────
# APPLICATION INTAKE
# ─────────────────────────────────────────────

def create_candidate_profile(db: Session, payload: CandidateApplicationCreate, job_uuid: uuid.UUID) -> CandidateProfile:
    """Save a new candidate application to the database."""
    profile = CandidateProfile(
        job_id        = job_uuid,
        name          = payload.name,
        email         = payload.email,
        phone         = payload.phone,
        github_url    = payload.github_url,
        portfolio_url = payload.portfolio_url,
        linkedin_url  = payload.linkedin_url,
        cover_note    = payload.cover_note,
        status        = CandidateStatus.received,
    )
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile


def get_candidate_profile(db: Session, candidate_id: uuid.UUID) -> CandidateProfile | None:
    return db.query(CandidateProfile).filter(CandidateProfile.id == candidate_id).first()


def get_candidates_for_job(db: Session, job_id: uuid.UUID) -> list[CandidateProfile]:
    return db.query(CandidateProfile).filter(CandidateProfile.job_id == job_id).all()


def update_candidate_status(db: Session, candidate_id: uuid.UUID, status: str) -> None:
    db.query(CandidateProfile).filter(
        CandidateProfile.id == candidate_id
    ).update({"status": status})
    db.commit()


def save_parsed_resume(db: Session, candidate_id: uuid.UUID, raw_text: str, parsed: dict) -> None:
    db.query(CandidateProfile).filter(
        CandidateProfile.id == candidate_id
    ).update({
        "resume_raw_text": raw_text,
        "parsed_resume":   parsed,
    })
    db.commit()


# ─────────────────────────────────────────────
# SCORE PERSISTENCE
# ─────────────────────────────────────────────

def save_candidate_score(
    db: Session,
    candidate_id: uuid.UUID,
    job_id: uuid.UUID,
    scores: dict,
    analysis: dict,
) -> CandidateScore:
    """Persist the full scoring result for a candidate."""

    # Map decision string to enum
    decision_map = {
        "shortlist":  CandidateDecision.shortlist,
        "review":     CandidateDecision.review,
        "borderline": CandidateDecision.borderline,
        "reject":     CandidateDecision.reject,
    }

    score_record = CandidateScore(
        candidate_id             = candidate_id,
        job_id                   = job_id,
        final_score              = scores.get("final_score"),
        skill_match_score        = scores.get("skill_match_score"),
        experience_depth_score   = scores.get("experience_depth_score"),
        project_quality_score    = scores.get("project_quality_score"),
        github_activity_score    = scores.get("github_activity_score"),
        domain_alignment_score   = scores.get("domain_alignment_score"),
        communication_score      = scores.get("communication_score"),
        decision                 = decision_map.get(scores.get("decision", "reject"), CandidateDecision.reject),
        ai_reasoning             = analysis.get("ai_reasoning"),
        skills_matched           = analysis.get("skills_matched", []),
        skills_missing           = analysis.get("skills_missing", []),
        red_flags                = analysis.get("red_flags", []),
        strengths                = analysis.get("strengths", []),
        weaknesses               = analysis.get("weaknesses", []),
        confidence               = analysis.get("confidence"),
        score_weights_used       = scores.get("score_weights_used"),
    )

    db.add(score_record)
    db.commit()
    db.refresh(score_record)
    return score_record


def get_candidate_score(db: Session, candidate_id: uuid.UUID) -> CandidateScore | None:
    return db.query(CandidateScore).filter(
        CandidateScore.candidate_id == candidate_id
    ).first()


def get_shortlisted_candidates(db: Session, job_id: uuid.UUID) -> list[CandidateScore]:
    """Return all shortlisted/review candidates for a job, sorted by final_score desc."""
    return (
        db.query(CandidateScore)
        .filter(
            CandidateScore.job_id == job_id,
            CandidateScore.decision.in_([CandidateDecision.shortlist, CandidateDecision.review])
        )
        .order_by(CandidateScore.final_score.desc())
        .all()
    )


# ─────────────────────────────────────────────
# RESUME TEXT EXTRACTION
# ─────────────────────────────────────────────

def extract_resume_text(resume_base64: str, file_format: str) -> str:
    """
    Extract plain text from a base64-encoded resume file.
    Supports PDF and DOCX.
    """
    file_bytes = base64.b64decode(resume_base64)

    if file_format == "pdf":
        return _extract_pdf_text(file_bytes)
    elif file_format == "docx":
        return _extract_docx_text(file_bytes)
    else:
        return ""


def _extract_pdf_text(file_bytes: bytes) -> str:
    try:
        import pymupdf  # PyMuPDF
        doc = pymupdf.open(stream=file_bytes, filetype="pdf")
        text = "\n".join(page.get_text() for page in doc)
        return text.strip()
    except ImportError:
        try:
            import fitz
            doc = fitz.open(stream=file_bytes, filetype="pdf")
            return "\n".join(page.get_text() for page in doc).strip()
        except Exception as e:
            return f"PDF extraction failed: {str(e)}"
    except Exception as e:
        return f"PDF extraction failed: {str(e)}"


def _extract_docx_text(file_bytes: bytes) -> str:
    try:
        from docx import Document
        doc = Document(io.BytesIO(file_bytes))
        return "\n".join(para.text for para in doc.paragraphs if para.text.strip())
    except Exception as e:
        return f"DOCX extraction failed: {str(e)}"


# ─────────────────────────────────────────────
# DOMAIN TYPE INFERENCE
# ─────────────────────────────────────────────

DOMAIN_KEYWORDS = {
    "ai_ml":                ["machine learning", "ml", "ai", "deep learning", "llm", "nlp", "data science", "pytorch", "tensorflow"],
    "software_engineering": ["backend", "frontend", "fullstack", "api", "fastapi", "django", "node", "react", "java", "spring"],
    "design":               ["ux", "ui", "figma", "design", "prototyping", "wireframe", "user research"],
    "finance":              ["finance", "accounting", "excel", "financial modeling", "audit", "cfa"],
    "teaching":             ["teaching", "education", "curriculum", "classroom", "pedagogy", "instructional"],
    "cybersecurity":        ["security", "pentesting", "soc", "firewall", "vulnerability", "ethical hacking"],
    "devops":               ["devops", "kubernetes", "docker", "ci/cd", "terraform", "aws", "gcp", "azure"],
}


def infer_domain_type(role_title: str, required_skills: list[str]) -> str:
    """Infer domain type from role title and skills for exam calibration."""
    combined = (role_title + " " + " ".join(required_skills)).lower()

    best_domain = "software_engineering"
    best_hits   = 0

    for domain, keywords in DOMAIN_KEYWORDS.items():
        hits = sum(1 for kw in keywords if kw in combined)
        if hits > best_hits:
            best_hits   = hits
            best_domain = domain

    return best_domain


def infer_seniority(experience_min: int, experience_max: int, role_title: str) -> str:
    """Infer role seniority for exam calibration."""
    title_lower = role_title.lower()
    if any(w in title_lower for w in ["senior", "lead", "principal", "staff", "architect"]):
        return "senior"
    if any(w in title_lower for w in ["junior", "intern", "associate", "entry"]):
        return "junior"
    avg_exp = (experience_min + experience_max) / 2
    if avg_exp >= 5:
        return "senior"
    elif avg_exp >= 2:
        return "mid"
    else:
        return "junior"
