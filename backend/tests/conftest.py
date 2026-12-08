import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from backend.app.main import app
from backend.app.database.base import Base
from backend.app.database.session import get_db
from backend.app.database.seed_data import seed_database

SQLALCHEMY_DATABASE_URL = "sqlite:///./test_navastitva.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

@pytest.fixture(scope="session", autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    # Seed data into test database
    db = TestingSessionLocal()
    try:
        seed_database(db=db)
    except Exception as e:
        print("Seed notice:", e)
    finally:
        db.close()
    yield
    # Cleanup
    Base.metadata.drop_all(bind=engine)

@pytest.fixture
def client():
    return TestClient(app)
