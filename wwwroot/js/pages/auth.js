import { apiRequest } from "../api.js";

function authLayout({ title, subtitle, content, footer }) {
    return `
        <section class="auth-page">
            <div class="container-fluid min-vh-100">
                <div class="row min-vh-100">
                    <div class="col-12 col-lg-6 d-flex flex-column px-4 px-sm-5 py-4 py-lg-5">
                        <a href="#/login" class="auth-brand">THE APP</a>
                        <div class="auth-card mx-auto my-auto py-4">
                            <p class="auth-kicker">Start your journey</p>
                            <h1 class="auth-title mb-4">${title}</h1>
                            ${subtitle ? `<p class="text-secondary mb-4">${subtitle}</p>` : ""}
                            ${content}
                        </div>
                        <div class="auth-card mx-auto w-100 text-center small text-secondary">${footer}</div>
                    </div>
                    <div class="auth-visual col-lg-6 d-none d-lg-flex">
                        <div class="auth-visual-copy">
                            <h2>Manage users simply.</h2>
                            <p class="mb-0 opacity-75">Secure access, clear account states and fast bulk actions in one workspace.</p>
                        </div>
                    </div>
                </div>
            </div>
        </section>`;
}

export function renderLogin(app, navigate, showToast) {
    app.innerHTML = authLayout({
        title: "Sign In to The App",
        subtitle: "Use your account to continue.",
        content: `
            <form id="login-form" novalidate>
                <div class="form-floating mb-3">
                    <input class="form-control" id="login-email" type="email" placeholder="name@example.com" required autocomplete="email">
                    <label for="login-email">E-mail</label>
                </div>
                <div class="form-floating mb-4">
                    <input class="form-control" id="login-password" type="password" placeholder="Password" required autocomplete="current-password">
                    <label for="login-password">Password</label>
                </div>
                <button class="btn btn-primary w-100 py-2" type="submit">Sign In</button>
            </form>`,
        footer: `Don't have an account? <a href="#/register">Sign up</a>`
    });

    app.querySelector("#login-form").addEventListener("submit", async event => {
        event.preventDefault();

        const form = event.currentTarget;
        if (!form.checkValidity()) {
            form.classList.add("was-validated");
            return;
        }

        const button = form.querySelector("button");
        button.disabled = true;

        try {
            const message = await apiRequest("/auth/signin", {
                method: "POST",
                body: JSON.stringify({
                    email: app.querySelector("#login-email").value.trim(),
                    password: app.querySelector("#login-password").value
                })
            });

            showToast(message.message, "success");
            navigate("#/users");
        } catch (error) {
            showToast(error.message, "danger");
        } finally {
            button.disabled = false;
        }
    });
}

export function renderRegister(app, navigate, showToast) {
    app.innerHTML = authLayout({
        title: "Create your account",
        subtitle: "Register now to manage users.",
        content: `
            <form id="register-form" novalidate>
                <div class="form-floating mb-3">
                    <input class="form-control" id="register-name" type="text" placeholder="Full name" required autocomplete="name">
                    <label for="register-name">Full name</label>
                </div>
                <div class="form-floating mb-3">
                    <input class="form-control" id="register-email" type="email" placeholder="name@example.com" required autocomplete="email">
                    <label for="register-email">E-mail</label>
                </div>
                <div class="form-floating mb-4">
                    <input class="form-control" id="register-password" type="password" placeholder="Password" required autocomplete="new-password">
                    <label for="register-password">Password</label>
                </div>
                <button class="btn btn-primary w-100 py-2" type="submit">Create account</button>
            </form>`,
        footer: `Already have an account? <a href="#/login">Sign in</a>`
    });

    app.querySelector("#register-form").addEventListener("submit", async event => {
        event.preventDefault();

        const form = event.currentTarget;
        if (!form.checkValidity()) {
            form.classList.add("was-validated");
            return;
        }

        const button = form.querySelector("button");
        button.disabled = true;

        try {
            const message = await apiRequest("/auth/signup", {
                method: "POST",
                body: JSON.stringify({
                    fullName: app.querySelector("#register-name").value.trim(),
                    email: app.querySelector("#register-email").value.trim(),
                    password: app.querySelector("#register-password").value
                })
            });

            showToast(message.message, "success");
            navigate("#/login");
        } catch (error) {
            showToast(error.message, "danger");
        } finally {
            button.disabled = false;
        }
    });
}