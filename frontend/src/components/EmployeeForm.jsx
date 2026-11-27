import { useEffect, useRef, useState } from "react";


const EMPTY_FORM = { name: "", email: "", department: "", salary: "" };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_SALARY = 9999999999.99; // NUMERIC(12,2) in the database

/** Check the form values. Returns an object like { email: "Enter a valid email." } */
function validate(values) {
  const errors = {};
  const name = values.name.trim();
  const email = values.email.trim();
  const department = values.department.trim();
  const salary = String(values.salary).trim();

  if (!name) errors.name = "Name is required.";
  else if (name.length > 100) errors.name = "Name must be 100 characters or less.";

  if (!email) errors.email = "Email is required.";
  else if (!EMAIL_PATTERN.test(email)) errors.email = "Enter a valid email address.";
  else if (email.length > 150) errors.email = "Email must be 150 characters or less.";

  if (!department) errors.department = "Department is required.";
  else if (department.length > 100)
    errors.department = "Department must be 100 characters or less.";

  if (salary === "") errors.salary = "Salary is required.";
  else if (Number.isNaN(Number(salary))) errors.salary = "Salary must be a number.";
  else if (Number(salary) < 0) errors.salary = "Salary cannot be negative.";
  else if (!/^\d+(\.\d{1,2})?$/.test(salary))
    errors.salary = "Use a plain number with at most 2 decimal places.";
  else if (Number(salary) > MAX_SALARY) errors.salary = "Salary is too large.";

  return errors;
}

/** One label + input + error message. */
function FormField({ id, label, error, children }) {
  return (
    <div className={`form-field${error ? " has-error" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

function EmployeeForm({ employee, departments, isSaving, onSubmit, onCancel }) {
  const [values, setValues] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const sectionRef = useRef(null);
  const nameInputRef = useRef(null);

  const isEditing = employee !== null;

  // When the user clicks "Edit" on a row (or cancels), fill or clear the form.
  useEffect(() => {
    if (employee) {
      setValues({
        name: employee.name,
        email: employee.email,
        department: employee.department,
        salary: String(employee.salary),
      });
      // Bring the form into view and put the cursor in the first field.
      sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      nameInputRef.current?.focus({ preventScroll: true });
    } else {
      setValues(EMPTY_FORM);
    }
    setErrors({});
  }, [employee]);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    // Remove the error message of a field as soon as the user edits it.
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault(); // stop the browser from reloading the page

    const validationErrors = validate(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const saved = await onSubmit({
      name: values.name.trim(),
      email: values.email.trim(),
      department: values.department.trim(),
      salary: Number(values.salary),
    });

    // Clear the form only after the backend accepted the data.
    if (saved) {
      setValues(EMPTY_FORM);
      setErrors({});
    }
  }

  // Props shared by every input (accessibility + error styling).
  const inputProps = (field) => ({
    id: `employee-${field}`,
    name: field,
    value: values[field],
    onChange: handleChange,
    "aria-invalid": errors[field] ? "true" : "false",
    "aria-describedby": errors[field] ? `employee-${field}-error` : undefined,
  });

  return (
    <section className="card" id="add-employee" ref={sectionRef}>
      <div className="card-header">
        <h2>{isEditing ? `Edit Employee #${employee.id}` : "Add Employee"}</h2>
        {isEditing && <span className="badge">Editing</span>}
      </div>

      <form className="employee-form" onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <FormField id="employee-name" label="Employee Name" error={errors.name}>
            <input
              {...inputProps("name")}
              ref={nameInputRef}
              type="text"
              placeholder="e.g. Adarsh Sharma"
              maxLength={100}
              autoComplete="off"
            />
          </FormField>

          <FormField id="employee-email" label="Email Address" error={errors.email}>
            <input
              {...inputProps("email")}
              type="email"
              placeholder="e.g. adarsh@example.com"
              autoComplete="off"
            />
          </FormField>

          <FormField
            id="employee-department"
            label="Department"
            error={errors.department}
          >
            <input
              {...inputProps("department")}
              type="text"
              placeholder="e.g. DevOps"
              maxLength={100}
              list="department-suggestions"
              autoComplete="off"
            />
            <datalist id="department-suggestions">
              {departments.map((department) => (
                <option key={department} value={department} />
              ))}
            </datalist>
          </FormField>

          <FormField id="employee-salary" label="Salary" error={errors.salary}>
            <input
              {...inputProps("salary")}
              type="number"
              placeholder="e.g. 45000"
              min="0"
              step="0.01"
              inputMode="decimal"
            />
          </FormField>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            {isSaving ? "Saving..." : isEditing ? "Update Employee" : "Add Employee"}
          </button>
          {isEditing && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onCancel}
              disabled={isSaving}
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

export default EmployeeForm;
