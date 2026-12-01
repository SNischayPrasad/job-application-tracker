"""JD keyword extraction microservice (optional).

POST /keywords {"text": "..."}               -> {"skills": [...]}
POST /match    {"jd": "...", "resume": "..."} -> {"score": 0-100, "matched": [...], "missing": [...]}

The NestJS API calls /keywords when NLP_URL is set and falls back to an
identical in-process dictionary otherwise.
"""
import re

from fastapi import FastAPI
from pydantic import BaseModel

SKILLS: dict[str, list[str]] = {
    "python": ["python"], "java": [r"java(?!script)"], "javascript": ["javascript"], "typescript": ["typescript"],
    "go": ["golang"], "rust": ["rust"], "c++": [r"c\+\+", "cpp"], "c#": ["c#", r"\.net"],
    "sql": ["sql", "mysql", r"postgres(?:ql)?"], "nosql": ["nosql", "mongodb", "dynamodb", "cassandra"],
    "react": [r"react(?:\.js)?"], "next.js": [r"next\.?js"], "angular": ["angular"], "vue": [r"vue(?:\.js)?"],
    "node": [r"node(?:\.js)?"], "nestjs": [r"nest\.?js"], "django": ["django"], "flask": ["flask"], "fastapi": ["fastapi"],
    "spring": [r"spring(?: boot)?"], "docker": ["docker"], "kubernetes": ["kubernetes", "k8s"], "terraform": ["terraform"],
    "aws": ["aws", "amazon web services"], "gcp": ["gcp", "google cloud"], "azure": ["azure"],
    "machine learning": ["machine learning", "ml"], "deep learning": ["deep learning"], "pytorch": ["pytorch"],
    "tensorflow": ["tensorflow"], "nlp": ["nlp", "natural language processing"], "data structures": ["data structures?"],
    "algorithms": ["algorithms?"], "git": ["git", "github"], "rest": [r"rest(?:ful)?"], "graphql": ["graphql"],
    "redis": ["redis"], "kafka": ["kafka"], "ci/cd": ["ci/cd", "continuous integration"], "linux": ["linux"],
    "tailwind": [r"tailwind(?:css)?"], "system design": ["system design", "distributed systems"],
    "microservices": ["microservices?"], "agile": ["agile", "scrum"], "testing": ["unit tests?", "jest", "pytest", "playwright"],
}
COMPILED = {k: [re.compile(rf"(^|[^a-z0-9]){p}(?![a-z0-9])", re.I) for p in v] for k, v in SKILLS.items()}


def extract(text: str) -> list[str]:
    t = f" {(text or '').lower()} "
    return sorted(k for k, rxs in COMPILED.items() if any(r.search(t) for r in rxs))


class KeywordsIn(BaseModel):
    text: str = ""


class MatchIn(BaseModel):
    jd: str
    resume: str


app = FastAPI(title="JobTracker NLP", version="1.0.0")


@app.get("/health")
def health():
    return {"ok": True}


@app.post("/keywords")
def keywords(body: KeywordsIn):
    return {"skills": extract(body.text)}


@app.post("/match")
def match(body: MatchIn):
    need, have = extract(body.jd), set(extract(body.resume))
    matched = [s for s in need if s in have]
    missing = [s for s in need if s not in have]
    score = round(100 * len(matched) / len(need)) if need else 0
    return {"score": score, "matched": matched, "missing": missing}
