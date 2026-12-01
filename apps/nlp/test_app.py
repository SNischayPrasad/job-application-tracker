from fastapi.testclient import TestClient

from app import app

client = TestClient(app)


def test_keywords():
    r = client.post("/keywords", json={"text": "Python, React, AWS and PostgreSQL. JavaScript a plus."})
    skills = r.json()["skills"]
    assert {"python", "react", "aws", "sql", "javascript"} <= set(skills)
    assert "java" not in skills


def test_match():
    r = client.post("/match", json={"jd": "python react aws docker", "resume": "React and Python developer"})
    assert r.json() == {"score": 50, "matched": ["python", "react"], "missing": ["aws", "docker"]}
