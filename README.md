# Employee Management System

A simple full-stack Employee Management System built with **React**, **FastAPI**, and **AWS RDS PostgreSQL**.

You can add, view, update, delete, and search employee records. The project can be run locally using VS Code and later deployed on an AWS EC2 instance using Docker.

> **Database:** This project uses AWS RDS PostgreSQL. You do not need to install PostgreSQL on your Windows laptop.
>


## Features

- Add new employees
- View all employees and employee details
- Update employee information
- Delete employees
- Search employees by name
- Dashboard statistics
- Input validation and error messages
- Swagger API documentation

## Technology Stack

| Part | Technology |
|---|---|
| Frontend | React, Vite, JavaScript |
| Backend | Python, FastAPI, SQLAlchemy |
| Database | AWS RDS PostgreSQL |
| Containerization | Docker |
| Web server | Nginx |
| Cloud | AWS EC2, AWS RDS |
| Version control | Git and GitHub |

## Project Structure

```text
employee-management-system/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── database.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   └── crud.py
│   ├── requirements.txt
│   ├── .env.example
│   ├── Dockerfile
│   └── .dockerignore
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   ├── .env.example
│   ├── Dockerfile
│   ├── nginx.conf
│   └── .dockerignore
├── .gitignore
└── README.md
```

## Requirements

Install these tools:

- [Python](https://www.python.org/downloads/)
- [Node.js](https://nodejs.org/)
- [Git](https://git-scm.com/)
- [VS Code](https://code.visualstudio.com/)
- Docker Desktop (for Docker testing)
- An AWS account with an RDS PostgreSQL database

## 1. Set Up AWS RDS PostgreSQL

Create a PostgreSQL database in **AWS RDS**.

When creating the database:

1. Choose **PostgreSQL** as the database engine.
2. Set a master username and password.
3. Set the initial database name to `employees`.
4. Under Connectivity, enable **Public access**.
5. Create or select an RDS security group.

In the RDS security group's inbound rules, allow:

| Type | Port | Source |
|---|---:|---|
| PostgreSQL | 5432 | Your public IP address (`/32`) |

Use your RDS endpoint, database name, username, and password in the backend configuration.

**Security note:** Public access makes the RDS instance reachable through the internet, but the security group should still restrict port `5432` to trusted IP addresses. Do not use `0.0.0.0/0`. For EC2 deployment, also allow PostgreSQL traffic from the EC2 security group. Use SSL with `sslmode=require`.

If your RDS database was created without an initial database name, create a database named `employees` before starting the backend.

## 2. Run the Backend Locally

Open the project folder in **VS Code**.

Open **Terminal → New Terminal**. The commands below use the VS Code terminal with **Command Prompt (CMD)**.

Go to the backend folder:

```cmd
cd backend
```

Create a virtual environment:

```cmd
python -m venv venv
```

Activate it:

```cmd
venv\Scripts\activate
```

Install the Python packages:

```cmd
pip install -r requirements.txt
```

Create your environment file:

```cmd
copy .env.example .env
```

Open `backend/.env` and add your AWS RDS connection details:

```env
DATABASE_URL=postgresql://USERNAME:PASSWORD@YOUR-RDS-ENDPOINT:5432/employees?sslmode=require
```

Replace the username, password, and endpoint with your own RDS details. Do not share your real database password or commit the `.env` file to GitHub.

Start the backend:

```cmd
uvicorn app.main:app --reload
```

The backend runs at:

```text
http://127.0.0.1:8000
```

Swagger API documentation:

```text
http://127.0.0.1:8000/docs
```

## 3. Run the Frontend Locally

Open a **second VS Code terminal**. Keep the backend terminal running.

Go to the frontend folder from the project root:

```cmd
cd frontend
```

Install packages:

```cmd
npm install
```

Create the frontend environment file:

```cmd
copy .env.example .env
```

Make sure `frontend/.env` contains:

```env
VITE_API_URL=http://localhost:8000
```

Start React:

```cmd
npm run dev
```

Open the frontend in your browser:

```text
http://localhost:5173
```

Your local application flow is:

```text
Browser → React (5173) → FastAPI (8000) → AWS RDS PostgreSQL (5432)
```

## 4. API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/employees` | Add an employee |
| GET | `/employees` | Get all employees |
| GET | `/employees/{id}` | Get one employee |
| PUT | `/employees/{id}` | Update an employee |
| DELETE | `/employees/{id}` | Delete an employee |
| GET | `/employees/search?name=adarsh` | Search employees by name |
| GET | `/health` | Check API and database connection |

You can test these endpoints using Swagger:

`http://localhost:8000/docs`

## 5. Push the Project to GitHub

Run these commands from the main project folder:

```cmd
git init
git add .
git status
git commit -m "Initial Employee Management System"
git branch -M main
git remote add origin YOUR_GITHUB_REPOSITORY_URL
git push -u origin main
```

Replace `YOUR_GITHUB_REPOSITORY_URL` with your GitHub repository URL.

Before pushing, check that `.env`, `venv`, and `node_modules` are not included. Never upload database credentials to GitHub.

## 6. Docker (Without Docker Compose)

Build and run the containers from the project root. Make sure Docker Desktop is running and `backend/.env` contains your AWS RDS connection string.

Create a Docker network:

```cmd
docker network create employee-network
```

Build the backend image:

```cmd
docker build -t employee-backend ./backend
```

Build the frontend image:

```cmd
docker build -t employee-frontend ./frontend
```

Run the backend:

```cmd
docker run -d --name employee-backend --network employee-network --env-file backend/.env -p 127.0.0.1:8000:8000 employee-backend
```

Run the frontend:

```cmd
docker run -d --name employee-frontend --network employee-network -p 80:80 employee-frontend
```

Open:

```text
http://localhost
```

Useful Docker commands:

```cmd
docker ps
docker logs employee-backend
docker logs employee-frontend
docker stop employee-backend employee-frontend
docker rm employee-backend employee-frontend
```

## 7. AWS EC2 Deployment

After testing the application locally and pushing it to GitHub:

1. Launch an EC2 instance.
2. Configure its security group to allow SSH (`22`) from your IP and HTTP (`80`) from users.
3. Allow PostgreSQL (`5432`) in the RDS security group from the EC2 security group.
4. Install Git and Docker on EC2.
5. Clone your GitHub repository.
6. Create `backend/.env` on EC2 with your AWS RDS connection string.
7. Build and run the backend and frontend Docker containers using the commands in the Docker section.

Do not upload your `.env` file or database password to GitHub. Keep the RDS security group restricted to your trusted IP and EC2 security group.

## Troubleshooting

| Problem | What to check |
|---|---|
| `uvicorn is not recognized` | Activate the virtual environment and run `python -m uvicorn app.main:app --reload`. |
| Database connection timeout | Check RDS public accessibility, subnet routing, and the RDS security group's inbound rule for port `5432`. |
| `database "employees" does not exist` | Create the `employees` database in RDS or set it as the initial database name. |
| Password authentication failed | Check the RDS username and password in `backend/.env`. |
| Frontend cannot reach backend | Make sure FastAPI is running and `VITE_API_URL` is correct. |
| CORS error | Check `CORS_ORIGINS` in `backend/.env` and restart FastAPI. |

## Future Improvements

- User login and authentication
- Admin and employee roles
- Pagination and sorting
- Automated tests
- HTTPS and a custom domain
- CI/CD using GitHub Actions
