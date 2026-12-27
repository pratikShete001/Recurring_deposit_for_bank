# Recurring Deposit for Bank

A Spring Boot REST API and React dashboard for managing recurring deposit accounts, customer details, nominees, and installment payments.

## Frontend

The responsive React dashboard is in `frontend/`. It uses Bootstrap and connects to the existing API with Spring Security HTTP Basic authentication.

### Run locally

1. Start the Spring Boot application on `http://localhost:8080` and make sure its MySQL database is configured.
2. Use an existing administrator account. The backend protects its admin-registration endpoint too, so the initial admin must be provisioned through your existing database/setup process.
3. In a separate terminal:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. Open the Vite URL shown in the terminal and sign in with the administrator username and password.

Vite proxies `/api` requests to `http://localhost:8080` during development. Credentials stay in browser memory and are cleared when signing out or refreshing the page.

The app uses HTTP Basic authentication because that is what the backend currently supports. Use HTTPS in deployment; Basic credentials are sent with each API request.

## API features in the dashboard

- View recurring deposit accounts and savings summaries.
- Register a customer, RD account, and nominee.
- Review installment history and record installment payments.
- Search accounts and delete an account.

The frontend is served separately from the backend in development. For deployment, serve both behind the same origin or configure an API reverse proxy; configure `VITE_API_BASE_URL` if the API uses a separate base path.