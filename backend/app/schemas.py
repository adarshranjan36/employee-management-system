from datetime import datetime
from decimal import Decimal

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_serializer,
    field_validator,
)


class EmployeeBase(BaseModel):
    """Fields shared by every employee schema."""

    # Remove spaces at the start/end of text values ("  Adarsh " -> "Adarsh").
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(..., min_length=1, max_length=100, examples=["Adarsh Sharma"])
    email: EmailStr = Field(..., examples=["adarsh@example.com"])
    department: str = Field(..., min_length=1, max_length=100, examples=["DevOps"])
    salary: Decimal = Field(..., ge=0, max_digits=12, decimal_places=2, examples=[45000])

    @field_validator("email")
    @classmethod
    def normalise_email(cls, value: str) -> str:
        """Store emails in lower case so Adarsh@x.com and adarsh@x.com are the same."""
        value = value.lower()
        if len(value) > 150:
            raise ValueError("email must be at most 150 characters long")
        return value

    @field_serializer("salary")
    def salary_as_number(self, value: Decimal) -> float:
        """Send salary to the frontend as a normal JSON number (45000.0), not a string."""
        return float(value)


class EmployeeCreate(EmployeeBase):
    """Body of POST /employees."""


class EmployeeUpdate(EmployeeBase):
    """Body of PUT /employees/{id}. PUT replaces all editable fields."""


class EmployeeResponse(EmployeeBase):
    """What the API returns for an employee."""

    # from_attributes lets Pydantic read data straight from a SQLAlchemy object.
    model_config = ConfigDict(from_attributes=True, str_strip_whitespace=True)

    id: int
    created_at: datetime
    updated_at: datetime
