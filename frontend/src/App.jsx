import { useEffect, useState } from "react";
import "./App.css";
import EmployeeForm from "./components/EmployeeForm.jsx";
import EmployeeList from "./components/EmployeeList.jsx";
import * as employeeService from "./services/employeeService.js";
import { formatCurrency } from "./utils/format.js";

const SEARCH_DELAY_MS = 300; // wait until the user stops typing before searching
const NOTIFICATION_MS = 4500; // how long a notification stays on screen

function App() {
  // ---- Data -----------------------------------------------------------------
  const [employees, setEmployees] = useState([]); // ALL employees (used for the statistics)
  const [searchResults, setSearchResults] = useState(null); // null = not searching
  const [searchTerm, setSearchTerm] = useState("");

  // ---- UI state -------------------------------------------------------------
  const [loading, setLoading] = useState(true); // first load of the table
  const [loadError, setLoadError] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [notification, setNotification] = useState(null); // { type, message }

  // Changing this number makes the effects below fetch fresh data from the backend.
  const [reloadCounter, setReloadCounter] = useState(0);
  const refreshData = () => setReloadCounter((count) => count + 1);

  function showNotification(type, message) {
    setNotification({ type, message });
  }

  // ---- Load ALL employees (on start, and after every add / edit / delete) -----
  useEffect(() => {
    // "ignore" prevents an old, slow response from overwriting newer data.
    let ignore = false;

    async function loadEmployees() {
      try {
        const data = await employeeService.getEmployees();
        if (!ignore) {
          setEmployees(data);
          setLoadError("");
        }
      } catch (error) {
        if (!ignore) setLoadError(error.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadEmployees();
    return () => {
      ignore = true;
    };
  }, [reloadCounter]);

  // ---- Search by name (debounced, and protected against out-of-order replies) --
  useEffect(() => {
    const term = searchTerm.trim();

    if (!term) {
      setSearchResults(null);
      setIsSearching(false);
      setSearchError("");
      return undefined;
    }

    let ignore = false;
    setIsSearching(true);
    setSearchError("");

    const timer = setTimeout(async () => {
      try {
        const data = await employeeService.searchEmployees(term);
        if (!ignore) {
          setSearchResults(data);
          setSearchError("");
        }
      } catch (error) {
        if (!ignore) setSearchError(error.message);
      } finally {
        if (!ignore) setIsSearching(false);
      }
    }, SEARCH_DELAY_MS);

    // Runs when the search text changes again: cancel the previous search.
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [searchTerm, reloadCounter]);

  // ---- Hide notifications automatically ------------------------------------
  useEffect(() => {
    if (!notification) return undefined;
    const timer = setTimeout(() => setNotification(null), NOTIFICATION_MS);
    return () => clearTimeout(timer);
  }, [notification]);

  // ---- Actions --------------------------------------------------------------
  /** Called by the form for both "add" and "update". Returns true on success. */
  async function handleSaveEmployee(employeeData) {
    setIsSaving(true);
    try {
      if (editingEmployee) {
        await employeeService.updateEmployee(editingEmployee.id, employeeData);
        showNotification("success", "Employee updated successfully.");
        setEditingEmployee(null);
      } else {
        await employeeService.createEmployee(employeeData);
        showNotification("success", "Employee added successfully.");
      }
      refreshData();
      return true;
    } catch (error) {
      showNotification("error", error.message);
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  /** Called by the list after the user confirmed the deletion dialog. */
  async function handleDeleteEmployee(employee) {
    try {
      await employeeService.deleteEmployee(employee.id);
      showNotification("success", `${employee.name} was deleted.`);
      if (editingEmployee?.id === employee.id) {
        setEditingEmployee(null); // do not keep editing a deleted employee
      }
    } catch (error) {
      showNotification("error", error.message);
    }
    refreshData(); // refresh the table in both cases
  }

  function handleRetry() {
    setLoading(true);
    refreshData();
  }

  // ---- Values calculated from the data returned by the backend ---------------
  const totalEmployees = employees.length;
  const departments = [
    ...new Set(employees.map((employee) => employee.department.trim())),
  ].sort((a, b) => a.localeCompare(b));
  // Count departments case-insensitively ("devops" and "DevOps" are one department).
  const totalDepartments = new Set(departments.map((name) => name.toLowerCase())).size;
  const averageSalary =
    totalEmployees === 0
      ? 0
      : employees.reduce((sum, employee) => sum + Number(employee.salary), 0) /
        totalEmployees;

  // What the table shows: search results while searching, otherwise everyone.
  const isSearchActive = searchTerm.trim() !== "";
  const visibleEmployees = isSearchActive ? (searchResults ?? []) : employees;
  const tableLoading = loading || (isSearchActive && searchResults === null && !searchError);
  const tableError = isSearchActive ? searchError : loadError;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">EM</span>
          <span className="brand-name">Employee Manager</span>
        </div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          <a href="#dashboard">Dashboard</a>
          <a href="#add-employee">Add Employee</a>
          <a href="#employees">Employees</a>
        </nav>
      </aside>

      <main className="main">
        <header className="page-header" id="dashboard">
          <h1>Employee Management System</h1>
          <p>Add, update, search and remove employee records.</p>
        </header>

        <section className="stats" aria-label="Employee statistics">
          <div className="stat-card">
            <span className="stat-label">Total Employees</span>
            <span className="stat-value">{totalEmployees}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Total Departments</span>
            <span className="stat-value">{totalDepartments}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Average Salary</span>
            <span className="stat-value">{formatCurrency(averageSalary)}</span>
          </div>
        </section>

        <EmployeeForm
          employee={editingEmployee}
          departments={departments}
          isSaving={isSaving}
          onSubmit={handleSaveEmployee}
          onCancel={() => setEditingEmployee(null)}
        />

        <EmployeeList
          employees={visibleEmployees}
          loading={tableLoading}
          error={tableError}
          searchTerm={searchTerm}
          isSearching={isSearching}
          onSearchChange={setSearchTerm}
          onRetry={handleRetry}
          onEdit={setEditingEmployee}
          onDelete={handleDeleteEmployee}
        />
      </main>

      {notification && (
        <div
          className={`toast toast-${notification.type}`}
          role={notification.type === "error" ? "alert" : "status"}
        >
          <span>{notification.message}</span>
          <button
            type="button"
            className="toast-close"
            aria-label="Dismiss notification"
            onClick={() => setNotification(null)}
          >
            &times;
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
