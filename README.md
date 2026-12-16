# Leave Management System

A simple leave management system built with Django and Next.js.

---

## Setup 

### Frontend

```
cd frontend
cp .env.example .env
```

Update the `.env` file with your environment variables in frontend folder. 

```
npm install
```

--- 

### Backend

```
cd backend
cp .env.example .env
```

Update the `.env` file with your environment variables in backend folder.

```
pip install -r requirements.txt
python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser
```

---

# Run the application

### Frontend

```
cd frontend
npm run dev
```

Open second terminal and run this command

### Backend

```
cd backend
python manage.py runserver
```

Backend will run on http://localhost:8000 and frontend will run on http://localhost:3000

Open: http://localhost:3000

---

## Database schema

### User

```
- id (Primary Key)
- name (string)
- email (string)
- password (string)
- role (choices: employee, manager, admin)
- is_active (boolean)
- created_at (datetime)
- updated_at (datetime)
```

### Otp

```
- id (Primary Key)
- user_id (Foreign Key to User)
- otp (string)
- created_at (datetime)
```

### PasswordResetToken

```
- id (Primary Key)
- user_id (Foreign Key to User)
- token (string)
- created_at (datetime)
```

### Leave

```
- id (Primary Key)
- user_id (Foreign Key to User)
- leave_type (choices: sick, casual)
- description (string)
- start_date (date)
- end_date (date)
- duration (integer)
- status (choices: pending, approved, rejected)
- reviewed_by (Foreign Key to User)
- reviewed_at (datetime)
- rejection_reason (string)
- created_at (datetime)
- updated_at (datetime)
```

---


