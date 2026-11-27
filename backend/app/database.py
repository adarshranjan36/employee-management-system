import os
import threading

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import declarative_base, sessionmaker

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise RuntimeError(
        "DATABASE_URL is not set. Copy backend/.env.example to backend/.env "
        "and put your PostgreSQL connection string in it."
    )

database_url = make_url(DATABASE_URL)
if database_url.drivername in ("postgres", "postgresql"):
    database_url = database_url.set(drivername="postgresql+psycopg2")

engine = create_engine(
    database_url,
    pool_pre_ping=True,
    connect_args={"connect_timeout": 10},
)

# A "session" is one conversation with the database. SessionLocal creates them.
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# All database models (tables) inherit from this Base class.
Base = declarative_base()

_tables_created = False
_tables_lock = threading.Lock()


def create_tables() -> None:

    global _tables_created
    if _tables_created:
        return
    with _tables_lock:
        if not _tables_created:
            Base.metadata.create_all(bind=engine)
            _tables_created = True


def get_db():

    create_tables()
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
