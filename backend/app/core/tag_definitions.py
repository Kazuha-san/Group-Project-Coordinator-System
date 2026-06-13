"""
tag_definitions.py — Static tag library used for the tag-weighted progress formula.

Each project has a `project_type` (software, research, marketing, sales).
At task-creation time the frontend fetches TAG_LIBRARY[project_type] and
shows it as a multi-select. Each tag has a weight from 1 (low effort/impact)
to 5 (foundational/high-stakes — if these stall, the whole project stalls).

When a task has multiple tags, use the MAX weight among its tags as the
task's effort weight (see calc_project_progress in progress.py).
"""

from __future__ import annotations

TAG_LIBRARY: dict[str, dict[str, int]] = {
    "software": {
        "architecture_core_system": 5,
        "database_schema": 4,
        "devops_infrastructure": 4,
        "backend_feature": 3,
        "api_integration": 3,
        "frontend_feature": 3,
        "bug_fix": 2,
        "ui_ux_design": 2,
        "testing_qa": 2,
        "research_spike": 2,
        "code_review": 1,
        "documentation": 1,
    },
    "research": {
        "core_finding_model_building": 5,
        "methodology_development": 5,
        "experiment_design": 4,
        "data_analysis": 4,
        "data_collection": 3,
        "survey_interview_design": 3,
        "data_cleaning_prep": 3,
        "peer_review_feedback": 2,
        "writing_documentation": 2,
        "literature_review": 1,
        "admin_logistics": 1,
    },
    "marketing": {
        "brand_strategy_positioning": 5,
        "campaign_launch_coordination": 4,
        "paid_ads_campaign": 4,
        "seo_content_strategy": 3,
        "market_research": 3,
        "partnership_influencer_outreach": 3,
        "email_campaign": 3,
        "content_writing": 2,
        "social_media_management": 2,
        "design_creative_assets": 2,
        "analytics_reporting": 2,
        "internal_admin": 1,
    },
    "sales": {
        "contract_deal_closing": 5,
        "negotiation": 4,
        "partnership_development": 4,
        "proposal_quote_prep": 3,
        "client_meeting_demo": 3,
        "market_competitor_analysis": 3,
        "account_management": 3,
        "lead_generation_prospecting": 2,
        "outreach_cold_contact": 2,
        "follow_up_nurture": 2,
        "forecasting_reporting": 2,
        "admin_crm_updates": 1,
    },
}

# Fallback weight for any tag/type not found in the library above.
DEFAULT_TAG_WEIGHT = 1


def get_tags_for_type(project_type: str) -> dict[str, int]:
    """Return the tag->weight map for a project type, falling back to software."""
    return TAG_LIBRARY.get(project_type, TAG_LIBRARY["software"])


def get_task_weight(tags: list[str] | None, project_type: str) -> int:
    """Given a task's tags and the project's type, return the task's effort weight.

    Uses the MAX weight among the task's tags (a task is as 'heavy' as its
    heaviest category). Returns DEFAULT_TAG_WEIGHT if no tags are set or none match.
    """
    tag_map = get_tags_for_type(project_type)
    if not tags:
        return DEFAULT_TAG_WEIGHT
    weights = [tag_map.get(tag, DEFAULT_TAG_WEIGHT) for tag in tags]
    return max(weights) if weights else DEFAULT_TAG_WEIGHT