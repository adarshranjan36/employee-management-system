
from sqlalchemy import Column, DateTime, Integer, Numeric, String, func

from .database import Base


class Employee(Base):
    """One row of the "employees" table."""

    __tablename__ = "employees"

    # Integer primary keys are auto-incrementing in PostgreSQL (SERIAL).
    id = Column(Integer, primary_key=True)
    name = Column(String(100), nullable=False)
    # unique=True makes PostgreSQL itself reject duplicate emails.
    email = Column(String(150), nullable=False, unique=True)
    department = Column(String(100), nullable=False)
    # NUMERIC(12,2): up to 12 digits in total, 2 of them after the decimal point.
    salary = Column(Numeric(12, 2), nullable=False)

    # The database fills this in with the current time when the row is created.
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    # Same at creation, and refreshed automatically every time the row is updated.
    updated_at = Column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )
