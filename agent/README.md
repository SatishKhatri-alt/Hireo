# Hireo — AI Agent System

LangGraph-powered multi-agent system that drives Hireo's hiring intelligence.

## Overview

All agents are orchestrated using **LangGraph** — a graph-based framework where each node is a discrete AI step with a single responsibility. Pipelines are compiled into deterministic, async graphs.

## Pipelines

### Candidate Pipeline
Runs when a candidate applies to a job. Three sequential nodes:

```
parse_resume → analyze_github → score_candidate → END
```

| Node | File | What it does |
|------|------|-------------|
| `parse_resume` | `nodes/resume_parser.py` | Extracts structured skills, experience, and education from PDF/DOCX |
| `analyze_github` | `nodes/github_analyzer.py` | Scores code quality and skill evidence from public GitHub repos |
| `score_candidate` | `nodes/candidate_scorer.py` | Produces a final explainable match score per required skill |

### Exam Pipeline
Runs when a candidate is invited to an exam.

```
generate_blueprint → generate_questions → END
```

| Node | File | What it does |
|------|------|-------------|
| `generate_blueprint` | `nodes/question_generator.py` | Creates a role-specific exam structure with topic coverage and difficulty levels |
| `generate_questions` | `nodes/question_generator.py` | Generates adaptive questions for the current exam level |

### Job Pipeline
Runs when a hiring request is created.

```
optimize_jd → generate_platform_content → END
```

| Node | File | What it does |
|------|------|-------------|
| `optimize_jd` | `nodes/jd_optimizer.py` | Rewrites the raw HR job description for clarity and inclusivity |
| `platform_content` | `nodes/platform_content.py` | Generates post variants for LinkedIn, Discord, and Twitter |

## Structure

```
agent/
├── graph/
│   ├── candidate_pipeline.py   # Compiled candidate evaluation graph
│   ├── exam_pipeline.py        # Compiled exam setup graph
│   └── job_pipeline.py         # Compiled job content graph
├── nodes/
│   ├── resume_parser.py
│   ├── github_analyzer.py
│   ├── candidate_scorer.py
│   ├── question_generator.py   # Contains both blueprint + question nodes
│   ├── jd_optimizer.py
│   └── platform_content.py
└── prompts/
    └── job_prompts.py          # System prompt templates for LLM calls
```

## LLM Provider

All agent nodes use **Groq API** (LLaMA/Mixtral) for fast, low-latency inference. The model and API key are configured via environment variables:

```
GROQ_API_KEY=...
```

LangSmith tracing is enabled in development for pipeline observability:

```
LANGSMITH_TRACING=true
LANGSMITH_API_KEY=...
LANGSMITH_PROJECT=...
```

## Design Principles

- Each node receives and returns a plain `dict` (the shared pipeline state)
- Nodes never call each other directly — all communication is via state
- Pipelines are async (`ainvoke`) and non-blocking
- Errors are caught per-pipeline and stored in the state under an `error` key — they never crash the API
