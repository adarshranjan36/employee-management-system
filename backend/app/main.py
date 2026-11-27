import logging
import os
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Path, Query, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError, OperationalError, SQLAlchemyError
from sqlalchemy.orm import Session

from . import crud, schemas
from .database import create_tables, get_db


logger = logging.getLogger("uvicorn.error")

# A valid employee id is a positive 32-bit integer (the PostgreSQL INTEGER range).
EmployeeId = Annotated[int, Path(ge=1, le=2_147_483_647, description="Employee ID")]


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Runs once when the server starts: create the tables if they are missing."""
    try:
        create_tables()
        logger.info("Database tables are ready.")
    except SQLAlchemyError as error:
        logger.error("Could not connect to the database at startup: %s", error)
    yield


app = FastAPI(
    title="Employee Management System API",
    description="Simple REST API to manage employee records (FastAPI + PostgreSQL).",
    version="1.0.0",
    lifespan=lifespan,
    root_path=os.getenv("ROOT_PATH", ""),
)


allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Database error handling: turn database problems into clean JSON responses.
# ---------------------------------------------------------------------------
@app.exception_handler(OperationalError)
async def database_unavailable_handler(request: Request, error: OperationalError):
    """The database cannot be reached (down, wrong host, firewall, wrong password ...)."""
    logger.error("Database connection problem: %s", error)
    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content={"detail": "The database is unavailable. Please try again later."},
    )


@app.exception_handler(SQLAlchemyError)
async def database_error_handler(request: Request, error: SQLAlchemyError):
    """Any other unexpected database error."""
    logger.error("Database error: %s", error)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "A database error occurred."},
    )


def email_conflict() -> HTTPException:
    """The same 409 error is used by create and update."""
    return HTTPException(
        status_code=status.HTTP_409_CONFLICT,
        detail="An employee with this email already exists.",
    )


def employee_not_found() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found."
    )


# ---------------------------------------------------------------------------
# Basic endpoints
# ---------------------------------------------------------------------------
@app.get("/", tags=["General"])
def read_root():
    return {"message": "Employee Management System API is running.", "docs": "/docs"}


@app.get("/health", tags=["General"])
def health_check(db: Session = Depends(get_db)):
    """Checks that the API can really talk to PostgreSQL (useful for RDS tests)."""
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": "connected"}


# ---------------------------------------------------------------------------
# Employee endpoints
# ---------------------------------------------------------------------------
@app.post(
    "/employees",
    response_model=schemas.EmployeeResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Employees"],
)
def create_employee(employee: schemas.EmployeeCreate, db: Session = Depends(get_db)):
    """Create a new employee. Returns 409 if the email is already used."""
    if crud.get_employee_by_email(db, employee.email):
        raise email_conflict()
    try:
        return crud.create_employee(db, employee)
    except IntegrityError:
        # Two requests with the same email at the same moment: the database's
        # UNIQUE constraint is the last line of defence.
        db.rollback()
        raise email_conflict()


@app.get("/employees", response_model=list[schemas.EmployeeResponse], tags=["Employees"])
def list_employees(db: Session = Depends(get_db)):
    """Return all employees."""
    return crud.get_employees(db)


# IMPORTANT: this route must be declared BEFORE "/employees/{employee_id}".
# Otherwise FastAPI would treat the word "search" as an employee id.
@app.get(
    "/employees/search",
    response_model=list[schemas.EmployeeResponse],
    tags=["Employees"],
)
def search_employees(
    name: str = Query(..., min_length=1, description="Part of the employee name"),
    db: Session = Depends(get_db),
):
    """Case-insensitive search by name, e.g. /employees/search?name=adarsh"""
    return crud.search_employees_by_name(db, name.strip())


@app.get(
    "/employees/{employee_id}",
    response_model=schemas.EmployeeResponse,
    tags=["Employees"],
)
def get_employee(employee_id: EmployeeId, db: Session = Depends(get_db)):
    """Return one employee, or 404 if it does not exist."""
    db_employee = crud.get_employee(db, employee_id)
    if db_employee is None:
        raise employee_not_found()
    return db_employee


@app.put(
    "/employees/{employee_id}",
    response_model=schemas.EmployeeResponse,
    tags=["Employees"],
)
def update_employee(
    employee_id: EmployeeId,
    employee: schemas.EmployeeUpdate,
    db: Session = Depends(get_db),
):
    """Update an employee. 404 if missing, 409 if the new email belongs to someone else."""
    db_employee = crud.get_employee(db, employee_id)
    if db_employee is None:
        raise employee_not_found()

    # The email may stay the same, but it must not belong to ANOTHER employee.
    owner = crud.get_employee_by_email(db, employee.email)
    if owner is not None and owner.id != employee_id:
        raise email_conflict()

    try:
        return crud.update_employee(db, db_employee, employee)
    except IntegrityError:
        db.rollback()
        raise email_conflict()


@app.delete(
    "/employees/{employee_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    tags=["Employees"],
)
def delete_employee(employee_id: EmployeeId, db: Session = Depends(get_db)):
    """Delete an employee. Returns 204 (no content) on success, 404 if missing."""
    db_employee = crud.get_employee(db, employee_id)
    if db_employee is None:
        raise employee_not_found()
    crud.delete_employee(db, db_employee)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
