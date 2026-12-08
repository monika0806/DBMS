# ShareSpace: Separate Administrator Login

This update adds a separate administrator sign-in page and API endpoint while keeping student registration and student sign-in separate.

## New routes

- Student frontend login: `http://localhost:5173/`
- Administrator frontend login: `http://localhost:5173/admin-login`
- Student API: `POST http://127.0.0.1:5000/api/auth/login`
- Administrator API: `POST http://127.0.0.1:5000/api/auth/admin/login`

Both API requests accept JSON with `email` and `password`. The server checks the account's role in the `users` table. The student endpoint accepts only `student`; the admin endpoint accepts only `admin`. Registration continues to create student accounts only.

## Run locally

1. Keep your existing MySQL database and administrator row. No schema migration is required for this change.
2. In `backend/`, create your local `.env` file using `.env.example` as a template. Keep real credentials and `JWT_SECRET` private.
3. Start the Flask backend using your usual virtual environment and `python app.py` command.
4. In `frontend/`, install dependencies if needed with `npm install`, then run `npm run dev`.
5. Open `http://localhost:5173/admin-login` and sign in with the existing admin account.

## Security notes

- Admin authorization is enforced by the backend role check; hiding the admin page in React is not the security boundary.
- Public registration hardcodes the database role to `student`.
- Do not commit or share `.env`, database passwords, or JWT secrets.
