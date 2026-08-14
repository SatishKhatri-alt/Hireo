from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from backend.db.database import get_db, SessionLocal          # ← SessionLocal for background tasks
from backend.schema.hiring_request import (
    HiringRequestCreate,
    HiringRequestCreateResponse,
    HiringRequestStatusResponse,
    DistributionStatusItem,
    StatusUpdateRequest,
)
from backend.service.hiring_request_service import (
    create_hiring_request,
    update_optimized_description,
    activate_hiring_request,
    update_request_status,
    get_hiring_request,
    create_distribution_records,
    update_distribution_record,
    get_distributions_for_job,
)
from backend.service.distribution_service import trigger_n8n_distribution
from backend.db.models import Interview
from agent.graph.job_pipeline import run_job_pipeline
from agent.nodes.image_generator import image_generator_node
from backend.utils.setting import Settings
from backend.utils.redis_client import cache_get, cache_set, cache_delete_pattern
from pydantic import BaseModel
from typing import List
import uuid
import json

settings = Settings()

router = APIRouter(prefix="/hiring-request", tags=["Layer 1 — Hiring Request"])


# ─────────────────────────────────────────────
# GET /hiring-request/list
# ─────────────────────────────────────────────

@router.get("/list")
def list_requests(db: Session = Depends(get_db)):
    """List all hiring requests ordered by most recent."""
    cache_key = "cache:hiring_requests:list"
    cached = cache_get(cache_key)
    if cached:
        return json.loads(cached)

    from backend.db.models import HiringRequest as HRModel
    jobs = db.query(HRModel).order_by(HRModel.created_at.desc()).all()
    response = [
        {
            "id":                          str(j.id),
            "company_name":                j.company_name,
            "role_title":                  j.role_title,
            "department":                  j.department,
            "experience_min":              j.experience_min,
            "experience_max":              j.experience_max,
            "required_skills":             j.required_skills,
            "preferred_skills":            j.preferred_skills,
            "raw_job_description":         j.raw_job_description,
            "optimized_job_description":   j.optimized_job_description,
            "employment_type":             j.employment_type,
            "work_mode":                   j.work_mode,
            "location":                    j.location,
            "salary_min":                  j.salary_min,
            "salary_max":                  j.salary_max,
            "hiring_urgency":              j.hiring_urgency,
            "status":                      j.status,
            "posting_config":              j.posting_config,
            "created_at":                  j.created_at.isoformat() if j.created_at else None,
        }
        for j in jobs
    ]
    cache_set(cache_key, json.dumps(response, default=str), ttl_seconds=120)
    return response


# ─────────────────────────────────────────────
# POST /hiring-request/create
# ─────────────────────────────────────────────

@router.post("/create", response_model=HiringRequestCreateResponse, status_code=201)
async def create_request(
    payload: HiringRequestCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """
    Create a hiring request.
    Returns immediately — AI pipeline runs as a background task with its OWN DB session.
    """
    # 1. Save hiring request (status = DRAFT)
    request = create_hiring_request(db, payload)

    # 2. Create interview for this job
    interview = Interview(job_id=request.id)
    db.add(interview)
    db.commit()

    # 3. Create per-platform distribution records
    platforms = [p.value for p in payload.posting_config.platforms]
    create_distribution_records(db, request.id, platforms)

    # Log activity
    from backend.service.activity_service import log_activity
    from backend.routes.sse import broadcast_invalidation
    log_activity("job", "job_created", f"New job created: {payload.role_title} at {payload.company_name}", {"job_id": str(request.id), "role_title": payload.role_title, "platforms": platforms})
    broadcast_invalidation(["jobs", "activity"], f"New job: {payload.role_title}")
    cache_delete_pattern("cache:hiring_requests:*")

    # 3. Background task uses its own session — never passes the request session
    background_tasks.add_task(
        _run_ai_and_distribute,
        job_id   = request.id,
        payload  = payload,
    )

    return HiringRequestCreateResponse(
        status               = "success",
        request_id           = str(request.id),
        ai_status            = "pipeline_started",
        distribution_status  = {p: "queued" for p in platforms},
        message              = "Hiring request created. AI is generating content in the background.",
    )


# ─────────────────────────────────────────────
# GET /hiring-request/{request_id}
# ─────────────────────────────────────────────

@router.get("/{request_id}", response_model=HiringRequestStatusResponse)
def get_request_status(request_id: str, db: Session = Depends(get_db)):
    """Get current status of a hiring request including per-platform distribution status."""
    try:
        job_uuid = uuid.UUID(request_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid request_id format")

    cache_key = f"cache:hiring_requests:{request_id}"
    cached = cache_get(cache_key)
    if cached:
        return json.loads(cached)

    request = get_hiring_request(db, job_uuid)
    if not request:
        raise HTTPException(status_code=404, detail="Hiring request not found")

    distributions = get_distributions_for_job(db, job_uuid)

    response = HiringRequestStatusResponse(
        request_id                = str(request.id),
        role_title                = request.role_title,
        company_name              = request.company_name,
        status                    = request.status,
        optimized_job_description = request.optimized_job_description,
        distributions             = [
            DistributionStatusItem(platform=d.platform, status=d.status)
            for d in distributions
        ],
    )
    cache_set(cache_key, json.dumps(response.model_dump(), default=str), ttl_seconds=120)
    return response


# ─────────────────────────────────────────────
# PATCH /hiring-request/{request_id}/status
# ─────────────────────────────────────────────

@router.patch("/{request_id}/status")
def update_status(
    request_id: str,
    body: StatusUpdateRequest,
    db: Session = Depends(get_db),
):
    """Update hiring request lifecycle: active | paused | closed | archived."""
    allowed = {"active", "paused", "closed", "archived"}
    if body.status not in allowed:
        raise HTTPException(status_code=400, detail=f"Invalid status. Allowed: {allowed}")

    try:
        job_uuid = uuid.UUID(request_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid request_id format")

    updated = update_request_status(db, job_uuid, body.status)
    if not updated:
        raise HTTPException(status_code=404, detail="Hiring request not found")

    cache_delete_pattern("cache:hiring_requests:*")
    return {"status": "updated", "request_id": request_id, "new_status": body.status}


# ─────────────────────────────────────────────
# PUT /hiring-request/{request_id}
# ─────────────────────────────────────────────

@router.put("/{request_id}")
def update_request(request_id: str, body: dict, db: Session = Depends(get_db)):
    """Update hiring request fields (role, skills, description, etc.)."""
    try:
        job_uuid = uuid.UUID(request_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid request_id format")

    from backend.db.models import HiringRequest as HRModel
    job = db.query(HRModel).filter(HRModel.id == job_uuid).first()
    if not job:
        raise HTTPException(status_code=404, detail="Hiring request not found")

    updatable = [
        "company_name", "role_title", "department", "experience_min", "experience_max",
        "required_skills", "preferred_skills", "raw_job_description",
        "employment_type", "work_mode", "location", "salary_min", "salary_max",
        "hiring_urgency", "posting_config",
    ]
    for field in updatable:
        if field in body:
            setattr(job, field, body[field])
    db.commit()

    cache_delete_pattern("cache:hiring_requests:*")
    return {"status": "updated", "request_id": request_id}


# ─────────────────────────────────────────────
# POST /hiring-request/{request_id}/preview
# ─────────────────────────────────────────────

@router.post("/{request_id}/preview")
async def preview_posts(request_id: str, db: Session = Depends(get_db)):
    """
    Generate AI content + image prompts for all selected platforms.
    Returns previews for HR to review/edit before publishing.
    """
    try:
        job_uuid = uuid.UUID(request_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid request_id format")

    request = get_hiring_request(db, job_uuid)
    if not request:
        raise HTTPException(status_code=404, detail="Hiring request not found")

    posting_config = request.posting_config or {}
    platforms = posting_config.get("platforms", [])
    if not platforms:
        raise HTTPException(status_code=400, detail="No platforms selected for this job")

    pipeline_input = _build_pipeline_input(request, platforms, posting_config)
    result = await run_job_pipeline(pipeline_input)

    if result.get("error"):
        raise HTTPException(status_code=500, detail=f"AI generation failed: {result['error']}")

    if result.get("optimized_jd"):
        update_optimized_description(db, job_uuid, result["optimized_jd"])

    image_result = image_generator_node({
        "role_title":      request.role_title,
        "company_name":    request.company_name,
        "work_mode":       request.work_mode or "remote",
        "required_skills": request.required_skills or [],
        "platforms":       platforms,
    })

    platform_posts  = result.get("platform_posts", {})
    platform_images = image_result.get("platform_images", {})

    return {
        "request_id":    request_id,
        "optimized_jd":  result.get("optimized_jd", ""),
        "platforms": [
            {
                "platform":     platform,
                "content":      platform_posts.get(platform, ""),
                "image_prompt": platform_images.get(platform, ""),
            }
            for platform in platforms
        ],
    }


# ─────────────────────────────────────────────
# POST /hiring-request/{request_id}/publish
# ─────────────────────────────────────────────

class PlatformPost(BaseModel):
    platform: str
    content: str
    image_prompt: str = ""


class PublishRequest(BaseModel):
    platforms: List[PlatformPost]


@router.post("/{request_id}/publish")
async def publish_posts(request_id: str, body: PublishRequest, db: Session = Depends(get_db)):
    """
    Publish HR-reviewed (and optionally edited) posts to selected platforms via n8n.
    """
    try:
        job_uuid = uuid.UUID(request_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid request_id format")

    request = get_hiring_request(db, job_uuid)
    if not request:
        raise HTTPException(status_code=404, detail="Hiring request not found")

    platforms_list = [p.platform for p in body.platforms]

    for p in body.platforms:
        update_distribution_record(db, job_uuid, p.platform, status="queued", content=p.content)

    webhook_result = await trigger_n8n_distribution(
        job_id          = job_uuid,
        platform_posts  = {p.platform: p.content for p in body.platforms},
        posting_config  = request.posting_config or {},
        platform_images = {p.platform: p.image_prompt for p in body.platforms},
    )

    activate_hiring_request(db, job_uuid)

    return {
        "status":              "published",
        "request_id":          request_id,
        "platforms_triggered": platforms_list,
        "webhook_result":      webhook_result,
    }


# ─────────────────────────────────────────────
# POST /hiring-request/distribution-callback
# Called by n8n after posting completes
# ─────────────────────────────────────────────

@router.post("/distribution-callback")
async def distribution_callback(body: dict, db: Session = Depends(get_db)):
    """n8n calls this after posting. Updates distribution records with post URLs or errors."""
    job_id  = body.get("job_id")
    results = body.get("results", {})

    if not job_id:
        raise HTTPException(status_code=400, detail="job_id is required")

    try:
        job_uuid = uuid.UUID(job_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid job_id format")

    for platform, result in results.items():
        raw_status = result.get("status")
        # n8n sends boolean true/false OR string "success"/"failed"
        is_success = raw_status is True or raw_status == "success"
        update_distribution_record(
            db             = db,
            job_id         = job_uuid,
            platform       = platform.lower(),
            status         = "posted" if is_success else "failed",
            post_url       = result.get("post_url"),
            failure_reason = result.get("error"),
        )

    return {"status": "callback_processed", "job_id": job_id}


# ─────────────────────────────────────────────
# BACKGROUND TASK
# Uses its OWN DB session — never the request session
# ─────────────────────────────────────────────

async def _run_ai_and_distribute(
    job_id: uuid.UUID,
    payload: HiringRequestCreate,
):
    """
    Background task — creates its own DB session.
    FastAPI closes the request's DB session before this runs,
    so we MUST create a fresh session here.
    """
    # Own session — opened here, closed in finally
    db = SessionLocal()
    try:
        platforms = [p.value for p in payload.posting_config.platforms]

        pipeline_input = {
            "job_id":          str(job_id),
            "raw_jd":          payload.job_description,
            "role_title":      payload.role_title,
            "company_name":    payload.company_name,
            "required_skills": payload.required_skills,
            "preferred_skills": payload.preferred_skills or [],
            "experience_min":  payload.experience_min,
            "experience_max":  payload.experience_max,
            "work_mode":       payload.work_mode.value,
            "location":        payload.location,
            "salary_min":      payload.salary_min,
            "salary_max":      payload.salary_max,
            "platforms":       platforms,
            "posting_config":  payload.posting_config.model_dump(),
            "application_form_url": settings.APPLICATION_FORM_URL,
            "optimized_jd":    None,
            "platform_posts":  None,
            "error":           None,
        }

        result = await run_job_pipeline(pipeline_input)

        if result.get("error"):
            for platform in platforms:
                update_distribution_record(
                    db=db, job_id=job_id, platform=platform,
                    status="failed", failure_reason=result["error"],
                )
            return

        if result.get("optimized_jd"):
            update_optimized_description(db, job_id, result["optimized_jd"])

        platform_posts = result.get("platform_posts", {})
        for platform, content in platform_posts.items():
            update_distribution_record(
                db=db, job_id=job_id, platform=platform,
                status="queued", content=content,
            )

        image_result = image_generator_node({
            "role_title":      payload.role_title,
            "company_name":    payload.company_name,
            "work_mode":       payload.work_mode.value,
            "required_skills": payload.required_skills,
            "platforms":       platforms,
        })
        platform_images = image_result.get("platform_images", {})

        await trigger_n8n_distribution(
            job_id          = job_id,
            platform_posts  = platform_posts,
            posting_config  = payload.posting_config.model_dump(),
            platform_images = platform_images,
        )

        activate_hiring_request(db, job_id)

        from backend.service.activity_service import log_activity
        log_activity("job", "job_distributed", f"Job posted to {', '.join(platform_posts.keys())}", {"job_id": str(job_id), "platforms": list(platform_posts.keys())})

        # ── Generate exam blueprint + all 5 levels of questions ──
        from agent.graph.exam_pipeline import run_exam_setup, run_level_questions
        from backend.service.candidate_service import infer_domain_type, infer_seniority

        domain_type = infer_domain_type(payload.role_title, payload.required_skills)
        role_seniority = infer_seniority(payload.experience_min, payload.experience_max, payload.role_title)

        exam_state = await run_exam_setup({
            "job_id":          str(job_id),
            "role_title":      payload.role_title,
            "domain_type":     domain_type,
            "role_seniority":  role_seniority,
            "required_skills": payload.required_skills,
            "experience_min":  payload.experience_min,
            "experience_max":  payload.experience_max,
            "current_level":   "L1",
        })

        blueprint = exam_state.get("exam_blueprint", {})
        all_questions = {"L1": exam_state.get("generated_questions", [])}

        # Generate questions for L2-L5
        for lvl in ["L2", "L3", "L4", "L5"]:
            lvl_result = await run_level_questions(
                blueprint=blueprint,
                level=lvl,
                role_title=payload.role_title,
                domain_type=domain_type,
                required_skills=payload.required_skills,
            )
            all_questions[lvl] = lvl_result.get("generated_questions", [])

        # Store on Interview record
        interview = db.query(Interview).filter(Interview.job_id == job_id).first()
        if interview:
            interview.blueprint = blueprint
            interview.questions = all_questions
            db.commit()

        log_activity("job", "exam_generated", f"Exam blueprint + 5 levels generated for {payload.role_title}", {"job_id": str(job_id), "levels": list(all_questions.keys())})

    finally:
        db.close()   # always close — no matter what happens above


# ─────────────────────────────────────────────
# HELPER — build pipeline input from DB model
# ─────────────────────────────────────────────

def _build_pipeline_input(request, platforms: list, posting_config: dict) -> dict:
    return {
        "job_id":          str(request.id),
        "raw_jd":          request.raw_job_description,
        "role_title":      request.role_title,
        "company_name":    request.company_name,
        "required_skills": request.required_skills or [],
        "preferred_skills": request.preferred_skills or [],
        "experience_min":  request.experience_min,
        "experience_max":  request.experience_max,
        "work_mode":       request.work_mode,
        "location":        request.location,
        "salary_min":      request.salary_min,
        "salary_max":      request.salary_max,
        "platforms":       platforms,
        "posting_config":  posting_config,
        "application_form_url": settings.APPLICATION_FORM_URL,
        "optimized_jd":    None,
        "platform_posts":  None,
        "error":           None,
    }
