from sqlalchemy import select
from sqlalchemy.orm import Session

from . import models, schemas


def get_employees(db: Session) -> list[models.Employee]:
    """Return every employee, oldest first."""
    statement = select(models.Employee).order_by(models.Employee.id)
    return list(db.scalars(statement).all())


def get_employee(db: Session, employee_id: int) -> models.Employee | None:
    """Return one employee by id, or None if it does not exist."""
    return db.get(models.Employee, employee_id)


def get_employee_by_email(db: Session, email: str) -> models.Employee | None:
    """Return the employee that owns this email, or None."""
    statement = select(models.Employee).where(models.Employee.email == email)
    return db.scalars(statement).first()


def search_employees_by_name(db: Session, name: str) -> list[models.Employee]:
    escaped = name.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    statement = (
        select(models.Employee)
        .where(models.Employee.name.ilike(f"%{escaped}%", escape="\\"))
        .order_by(models.Employee.id)
    )
    return list(db.scalars(statement).all())


def create_employee(db: Session, employee: schemas.EmployeeCreate) -> models.Employee:
    """Insert a new employee and return it (including id and timestamps)."""
    db_employee = models.Employee(**employee.model_dump())
    db.add(db_employee)
    db.commit()
    db.refresh(db_employee)
    return db_employee


def update_employee(
    db: Session, db_employee: models.Employee, employee: schemas.EmployeeUpdate
) -> models.Employee:
    """Overwrite the editable fields of an existing employee."""
    for field, value in employee.model_dump().items():
        setattr(db_employee, field, value)
    db.commit()
    db.refresh(db_employee)
    return db_employee


def delete_employee(db: Session, db_employee: models.Employee) -> None:
    """Delete an employee."""
    db.delete(db_employee)
    db.commit()
