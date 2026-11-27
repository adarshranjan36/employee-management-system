import { useEffect, useRef, useState } from "react";
import { formatCurrency, formatDate } from "../utils/format.js";



/** The "Are you sure?" dialog shown before deleting. */
function ConfirmDeleteDialog({ employee, isDeleting, onConfirm, onCancel }) {
  const cancelButtonRef = useRef(null);

  // When the dialog opens, focus "Cancel" first (the safe choice).
  useEffect(() => {
    cancelButtonRef.current?.focus();
  }, []);

  // Let the Escape key close the dialog.
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape" && !isDeleting) onCancel();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isDeleting, onCancel]);

  return (
    <div className="modal-overlay" onClick={isDeleting ? undefined : onCancel}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h3 id="delete-dialog-title">Delete employee?</h3>
        <p>
          You are about to delete <strong>{employee.name}</strong> ({employee.email}).
          This cannot be undone.
        </p>
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            ref={cancelButtonRef}
            onClick={onCancel}
            disabled={isDeleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

function EmployeeList({
  employees,
  loading,
  error,
  searchTerm,
  isSearching,
  onSearchChange,
  onRetry,
  onEdit,
  onDelete,
}) {
  const [employeeToDelete, setEmployeeToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  async function confirmDelete() {
    setIsDeleting(true);
    await onDelete(employeeToDelete); // App shows the notification and refreshes
    setIsDeleting(false);
    setEmployeeToDelete(null);
  }

  const hasSearch = searchTerm.trim() !== "";

  function renderBody() {
    if (loading) {
      return (
        <div className="state-box" role="status">
          <span className="spinner" aria-hidden="true" />
          <p>Loading employees...</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="state-box state-error" role="alert">
          <p>{error}</p>
          <button type="button" className="btn btn-secondary" onClick={onRetry}>
            Try again
          </button>
        </div>
      );
    }

    if (employees.length === 0) {
      return (
        <div className="state-box">
          <p className="state-title">
            {hasSearch ? "No employees found" : "No employees yet"}
          </p>
          <p>
            {hasSearch
              ? `Nothing matches "${searchTerm.trim()}". Try a different name.`
              : "Add your first employee using the form above."}
          </p>
        </div>
      );
    }

    return (
      <div className="table-wrapper">
        <table className="employee-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Department</th>
              <th>Salary</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {employees.map((employee) => (
              <tr key={employee.id}>
                <td data-label="ID">{employee.id}</td>
                <td data-label="Name" className="cell-strong">
                  {employee.name}
                </td>
                <td data-label="Email">{employee.email}</td>
                <td data-label="Department">
                  <span className="tag">{employee.department}</span>
                </td>
                <td data-label="Salary">{formatCurrency(employee.salary)}</td>
                <td data-label="Created">{formatDate(employee.created_at)}</td>
                <td data-label="Actions">
                  <div className="row-actions">
                    <button
                      type="button"
                      className="btn btn-small btn-secondary"
                      onClick={() => onEdit(employee)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-small btn-danger-outline"
                      onClick={() => setEmployeeToDelete(employee)}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <section className="card" id="employees">
      <div className="card-header card-header-wrap">
        <h2>
          Employees
          {!loading && !error && <span className="count">{employees.length}</span>}
        </h2>

        <div className="search-box">
          <label htmlFor="employee-search" className="visually-hidden">
            Search employees by name
          </label>
          <input
            id="employee-search"
            type="search"
            placeholder="Search by name..."
            value={searchTerm}
            onChange={(event) => onSearchChange(event.target.value)}
            autoComplete="off"
          />
          {isSearching && <span className="spinner spinner-small" aria-label="Searching" />}
        </div>
      </div>

      {renderBody()}

      {employeeToDelete && (
        <ConfirmDeleteDialog
          employee={employeeToDelete}
          isDeleting={isDeleting}
          onConfirm={confirmDelete}
          onCancel={() => setEmployeeToDelete(null)}
        />
      )}
    </section>
  );
}

export default EmployeeList;
