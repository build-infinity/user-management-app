import { apiRequest, escapeHtml } from "../api.js";

let users = [];
let selectedIds = new Set();
let filterText = "";

function normalizeStatus(status) {
    const values = ["Active", "Blocked", "Unverified"];
    return typeof status === "number" ? values[status] : status;
}

function formatDate(value) {
    if (!value) {
        return "Never signed in";
    }

    return new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short"
    }).format(new Date(value));
}

function statusBadge(status) {
    const normalized = normalizeStatus(status);
    const className = `status-${normalized.toLowerCase()}`;
    return `<span class="status-badge ${className}">${escapeHtml(normalized)}</span>`;
}

function filteredUsers() {
    const term = filterText.trim().toLowerCase();
    if (!term) {
        return users;
    }

    return users.filter(user =>
        user.fullName.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term) ||
        normalizeStatus(user.status).toLowerCase().includes(term));
}

function tableRows() {
    const visibleUsers = filteredUsers();
    if (visibleUsers.length === 0) {
        return `
            <tr>
                <td colspan="5" class="empty-state">
                    <i class="bi bi-people"></i>
                    No users found.
                </td>
            </tr>`;
    }

    return visibleUsers.map(user => `
        <tr class="${normalizeStatus(user.status) === "Blocked" ? "blocked-user" : ""}">
            <td class="selection-cell">
                <input class="form-check-input user-checkbox" type="checkbox" value="${user.id}" aria-label="Select ${escapeHtml(user.fullName)}" ${selectedIds.has(user.id) ? "checked" : ""}>
            </td>
            <td>
                <div class="user-name">${escapeHtml(user.fullName)}</div>
                <div class="user-meta">Registered ${formatDate(user.registeredAt)}</div>
            </td>
            <td class="user-email">${escapeHtml(user.email)}</td>
            <td>${statusBadge(user.status)}</td>
            <td>
                <div class="last-login">${formatDate(user.lastLoginAt)}</div>
            </td>
        </tr>`).join("");
}

function updateSelectionUi(app) {
    const visibleUsers = filteredUsers();
    const selectAll = app.querySelector("#select-all");
    const selectedVisible = visibleUsers.filter(user => selectedIds.has(user.id)).length;
    const hasSelection = selectedIds.size > 0;

    selectAll.checked = visibleUsers.length > 0 && selectedVisible === visibleUsers.length;
    selectAll.indeterminate = selectedVisible > 0 && selectedVisible < visibleUsers.length;

    app.querySelector("#block-users").disabled = !hasSelection;
    app.querySelector("#unblock-users").disabled = !hasSelection;
    app.querySelector("#delete-users").disabled = !hasSelection;
    app.querySelector("#delete-unverified").disabled = !users.some(user => normalizeStatus(user.status) === "Unverified");
    app.querySelector("#selection-count").textContent = hasSelection ? `${selectedIds.size} selected` : "";
}

function bindTableEvents(app, showToast, navigate) {
    app.querySelector("#filter-users").oninput = event => {
        filterText = event.target.value;
        renderTable(app, showToast, navigate);
    };

    app.querySelector("#select-all").onchange = event => {
        for (const user of filteredUsers()) {
            if (event.target.checked) {
                selectedIds.add(user.id);
            } else {
                selectedIds.delete(user.id);
            }
        }
        renderTable(app, showToast, navigate);
    };

    app.querySelectorAll(".user-checkbox").forEach(checkbox => {
        checkbox.onchange = event => {
            const id = Number(event.target.value);
            if (event.target.checked) {
                selectedIds.add(id);
            } else {
                selectedIds.delete(id);
            }
            updateSelectionUi(app);
        };
    });

    app.querySelector("#block-users").onclick = () => runSelectedAction(app, "/users/block", "PATCH", "Users blocked successfully.", showToast, navigate);
    app.querySelector("#unblock-users").onclick = () => runSelectedAction(app, "/users/unblock", "PATCH", "Users unblocked successfully.", showToast, navigate);
    app.querySelector("#delete-users").onclick = () => runSelectedAction(app, "/users", "DELETE", "Users deleted successfully.", showToast, navigate);
    app.querySelector("#delete-unverified").onclick = () => runDeleteUnverified(app, showToast, navigate);
    app.querySelector("#signout").onclick = () => signOut(showToast, navigate);

    app.querySelectorAll('[data-bs-toggle="tooltip"]').forEach(element => bootstrap.Tooltip.getOrCreateInstance(element));
    updateSelectionUi(app);
}

async function loadUsers(app, showToast, navigate) {
    try {
        users = await apiRequest("/users");
        selectedIds = new Set([...selectedIds].filter(id => users.some(user => user.id === id)));
        renderTable(app, showToast, navigate);
    } catch (error) {
        if (error.status !== 401) {
            showToast(error.message, "danger");
        }
    }
}

async function runSelectedAction(app, url, method, fallbackMessage, showToast, navigate) {
    try {
        const result = await apiRequest(url, {
            method,
            body: JSON.stringify({ userIds: [...selectedIds] })
        });

        showToast(result.message ?? fallbackMessage, "success");
        selectedIds.clear();
        await loadUsers(app, showToast, navigate);
    } catch (error) {
        if (error.status !== 401) {
            showToast(error.message, "danger");
        }
    }
}

async function runDeleteUnverified(app, showToast, navigate) {
    try {
        const result = await apiRequest("/users/unverified", { method: "DELETE" });
        showToast(result.message, "success");
        selectedIds.clear();
        await loadUsers(app, showToast, navigate);
    } catch (error) {
        if (error.status !== 401) {
            showToast(error.message, "danger");
        }
    }
}

async function signOut(showToast, navigate) {
    try {
        const result = await apiRequest("/auth/signout", { method: "POST" });
        showToast(result.message, "success");
        navigate("#/login");
    } catch (error) {
        showToast(error.message, "danger");
    }
}

function renderTable(app, showToast, navigate) {
    const filterInput = app.querySelector("#filter-users");
    const cursorPosition = filterInput ? filterInput.selectionStart : null;

    app.querySelector("#users-table-body").innerHTML = tableRows();
    app.querySelector("#filter-users").value = filterText;
    if (cursorPosition !== null) {
        app.querySelector("#filter-users").setSelectionRange(cursorPosition, cursorPosition);
    }

    bindTableEvents(app, showToast, navigate);
}

export function renderUsers(app, navigate, showToast) {
    app.innerHTML = `
        <nav class="navbar app-navbar px-3 px-md-4">
            <div class="container-fluid px-0">
                <span class="app-logo">THE APP</span>
                <button id="signout" class="btn btn-outline-secondary btn-sm" type="button">
                    <i class="bi bi-box-arrow-right me-1"></i>Sign out
                </button>
            </div>
        </nav>
        <section class="content-shell">
            <div class="mb-4">
                <h1 class="page-heading">User management</h1>
                <p class="page-subtitle">Manage registered accounts and their access status.</p>
            </div>
            <div class="table-card">
                <div class="toolbar">
                    <button id="block-users" type="button" class="btn btn-outline-primary btn-text-on-small" disabled>
                        <i class="bi bi-lock-fill me-1"></i>Block
                    </button>
                    <button id="unblock-users" type="button" class="btn btn-outline-primary" disabled data-bs-toggle="tooltip" title="Unblock selected users" aria-label="Unblock selected users">
                        <i class="bi bi-unlock-fill"></i>
                    </button>
                    <button id="delete-users" type="button" class="btn btn-outline-danger" disabled data-bs-toggle="tooltip" title="Delete selected users" aria-label="Delete selected users">
                        <i class="bi bi-trash3-fill"></i>
                    </button>
                    <button id="delete-unverified" type="button" class="btn btn-outline-danger" disabled data-bs-toggle="tooltip" title="Delete all unverified users" aria-label="Delete all unverified users">
                        <i class="bi bi-person-x-fill"></i>
                    </button>
                    <span id="selection-count" class="small text-secondary ms-2"></span>
                    <span class="toolbar-spacer"></span>
                    <div class="toolbar-filter input-group">
                        <span class="input-group-text bg-white"><i class="bi bi-funnel"></i></span>
                        <input id="filter-users" type="search" class="form-control" placeholder="Filter users" aria-label="Filter users">
                    </div>
                </div>
                <div class="table-responsive">
                    <table class="table users-table align-middle">
                        <thead>
                            <tr>
                                <th class="selection-cell"><input id="select-all" class="form-check-input" type="checkbox" aria-label="Select or deselect all users"></th>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Status</th>
                                <th>Last login <i class="bi bi-arrow-down-short text-secondary" aria-hidden="true"></i></th>
                            </tr>
                        </thead>
                        <tbody id="users-table-body">
                            <tr><td colspan="5" class="empty-state">Loading users…</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </section>`;

    loadUsers(app, showToast, navigate);
}