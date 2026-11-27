
const API_BASE_URL = (import.meta.env.VITE_API_URL ?? "/api").replace(/\/+$/, "");

/** Turn an error response from FastAPI into a readable message. */
async function readErrorMessage(response) {
  try {
    const body = await response.json();

    // 404 / 409 / 503 errors: {"detail": "Employee not found."}
    if (typeof body.detail === "string") {
      return body.detail;
    }

    // Validation errors (422): a list like [{"loc": ["body", "email"], "msg": "..."}]
    if (Array.isArray(body.detail)) {
      return body.detail
        .map((problem) => {
          const field = problem.loc?.slice(1).join(" ");
          const message = String(problem.msg).replace(/^Value error, /, "");
          return field ? `${field}: ${message}` : message;
        })
        .join(". ");
    }
  } catch {
    // The response was not JSON. Fall through to the generic message.
  }
  return `Request failed (HTTP ${response.status}).`;
}

/** Shared helper: send a request, return the parsed JSON, or throw an Error. */
async function request(path, options = {}) {
  // Only requests that send data need the JSON header. Leaving it off GET and
  // DELETE avoids an extra "preflight" request in the browser.
  const headers = options.body ? { "Content-Type": "application/json" } : {};

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  } catch {
    // fetch() only fails like this when the server cannot be reached at all.
    throw new Error(
      `Cannot reach the server at "${API_BASE_URL}". Is the backend running?`
    );
  }

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  // DELETE answers "204 No Content": there is no JSON body to read.
  return response.status === 204 ? null : response.json();
}

/** GET /employees */
export function getEmployees() {
  return request("/employees");
}

/** GET /employees/{id}  (available for future use; the table already has the data) */
export function getEmployee(id) {
  return request(`/employees/${id}`);
}

/** GET /employees/search?name=... */
export function searchEmployees(name) {
  return request(`/employees/search?name=${encodeURIComponent(name)}`);
}

/** POST /employees */
export function createEmployee(employee) {
  return request("/employees", {
    method: "POST",
    body: JSON.stringify(employee),
  });
}

/** PUT /employees/{id} */
export function updateEmployee(id, employee) {
  return request(`/employees/${id}`, {
    method: "PUT",
    body: JSON.stringify(employee),
  });
}

/** DELETE /employees/{id} */
export function deleteEmployee(id) {
  return request(`/employees/${id}`, { method: "DELETE" });
}
