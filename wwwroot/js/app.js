import { renderLogin, renderRegister } from "./pages/auth.js";
import { renderUsers } from "./pages/users.js";

const app = document.querySelector("#app");

function navigate(route) {
    location.hash = route;
}

function showToast(message, type) {
    const toast = document.createElement("div");
    toast.className = `toast align-items-center text-bg-${type} border-0`;
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    toast.setAttribute("aria-atomic", "true");
    toast.innerHTML = `
        <div class="d-flex">
            <div class="toast-body"></div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
        </div>`;
    toast.querySelector(".toast-body").textContent = message;
    document.querySelector("#toast-container").append(toast);
    toast.addEventListener("hidden.bs.toast", () => toast.remove());
    new bootstrap.Toast(toast, { delay: 4500 }).show();
}

function renderRoute() {
    const route = location.hash || "#/login";

    if (!location.hash) {
        navigate("#/login");
        return;
    }

    if (route === "#/register") {
        document.title = "Register | User Management";
        renderRegister(app, navigate, showToast);
        return;
    }

    if (route === "#/users") {
        document.title = "Users | User Management";
        renderUsers(app, navigate, showToast);
        return;
    }

    document.title = "Sign in | User Management";
    renderLogin(app, navigate, showToast);
}

window.addEventListener("hashchange", renderRoute);
renderRoute();
