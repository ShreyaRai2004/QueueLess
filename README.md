# QueueLess — Multi-Sector Smart Queue Management System

**A real-time, multi-sector queue management platform built with the MERN stack to simplify service queues, reduce waiting-room congestion, and improve customer service experiences.**

QueueLess enables organizations across different sectors to manage digital tokens, monitor live queues, and serve customers through a centralized queue management system. Customers can join queues digitally, track their position, and receive in-app notifications when their token is called.

## Overview

Traditional service queues often involve long waiting times, crowded waiting areas, and limited visibility into queue progress.

QueueLess addresses these challenges by providing a digital queue management platform that connects customers with service organizations through real-time updates and role-based access.

The system supports multiple sectors through a common platform while maintaining independent organizational queues, services, staff access, and sector-specific token prefixes.

## Key Features

### Multi-Sector Queue Management
- Supports Education, Banking & Finance, Healthcare, Government & Passport Services, Business & Customer Service, Salon & Personal Services, and Other Services.
- Maintains independent queues for different organizations and service sectors.
- Provides sector-specific service selection and token generation.
- Uses separate organizational queue management rather than combining unrelated sectors into one queue.

### Digital Token System
- Generate digital queue tokens without requiring physical queue tickets.
- Automatically assign sequential tokens based on the selected service.
- Use sector-specific token prefixes for easy identification.
- Reset daily token numbering based on the India Standard Time service day.
- Prevent customers from holding multiple active tokens simultaneously.

### Real-Time Queue Updates
- Live queue updates using Socket.IO.
- Track waiting and currently called tokens.
- Automatically refresh queue information when staff perform queue actions.
- Notify customers in-app when their token is called.

### Staff Queue Operations
- Call the next waiting customer.
- Complete served tokens.
- Skip tokens when a customer is unavailable.
- Recall previously called tokens.
- Pause or resume organizational queues.

### Organization & Service Management
- Create and manage service organizations.
- Configure sector-specific services.
- Support organization and branch-based queue structures.
- Enable or disable queue and appointment functionality through service settings.

### Authentication & Role-Based Access
- Secure registration and login using JWT authentication.
- Password hashing using bcrypt.
- Role-based access for customers, patients, students, applicants, staff, organization administrators, branch managers, and other administrative roles.
- Organization-scoped access for staff queue operations.

### Appointment Support
- Support appointment booking for enabled services.
- Validate appointment availability and scheduled times.
- Maintain appointment records with status tracking.

### Queue History & Monitoring
- View personal token history.
- Track waiting, called, completed, skipped, and cancelled tokens.
- Estimate waiting time using recent completed service durations.
- Provide administrative queue and service overview information.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Real-Time Communication | Socket.IO |
| Authentication | JWT, bcrypt |
| Validation | Zod |
| API Communication | REST APIs, Axios |
| Development Tools | Git, GitHub, Postman |

## System Architecture

```text
             Customer / Staff
                    |
                    v
          React + Vite Frontend
                    |
          REST API + Socket.IO
                    |
                    v
         Node.js + Express Server
                    |
          Authentication & Access
                    |
                    v
             MongoDB Atlas
                    |
       Organizations / Services
         Users / Queue Tickets
          Appointments / History
```

## Application Workflow

1. Customers register or sign in to the platform.
2. Customers access their assigned sector and organization.
3. Available services are displayed for the organization.
4. Customers select a service and generate a digital queue token.
5. The backend manages token allocation and queue status.
6. Staff monitor the queue and call the next waiting customer.
7. The customer receives a real-time in-app notification when their token is called.
8. Staff complete, skip, or recall tokens as required.
9. Queue updates are reflected across connected clients.

## Project Structure

```text
QueueLess/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── ...
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── index.js
│   ├── package.json
│   └── ...
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites
- Node.js and npm
- MongoDB Atlas account or a local MongoDB instance
- Git

### Clone the Repository

```bash
git clone https://github.com/ShreyaRai2004/QueueLess.git
cd QueueLess
```

### Configure the Backend

Navigate to the server directory:

```bash
cd server
npm install
```

Create a `.env` file:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_secret_key
CLIENT_URL=http://localhost:5173
```

Start the backend:

```bash
npm run dev
```

### Configure the Frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

Open the local frontend URL provided by Vite, usually:

```text
http://localhost:5173
```

## API Overview

| Endpoint | Purpose |
|---|---|
| `/api/health` | API health check |
| `/api/sectors` | Retrieve supported sectors |
| `/api/organizations` | List active organizations and create organizations |
| `/api/branches` | Manage organization branches |
| `/api/services` | Retrieve and create services |
| `/api/auth/register` | Customer registration |
| `/api/auth/login` | User authentication |
| `/api/me` | Retrieve current user |
| `/api/queue` | Retrieve queue status |
| `/api/queue/join` | Generate a queue token |
| `/api/queue/:id/cancel` | Cancel a waiting token |
| `/api/queue/history` | Retrieve queue history |
| `/api/appointments` | Manage appointment records |
| `/api/staff/:action/:id?` | Staff queue operations |
| `/api/admin/overview` | Administrative queue overview |

## Engineering Highlights

- Designed a reusable multi-sector queue management architecture.
- Implemented organization-scoped queue handling to isolate service operations.
- Built real-time event communication using Socket.IO.
- Integrated JWT-based authentication and role-based authorization.
- Implemented daily token sequencing using a timezone-aware service-day mechanism.
- Used MongoDB schemas and indexes to structure queue, organization, service, and user data.
- Added request validation and server-side queue state checks.
- Connected customer and staff workflows through REST APIs and real-time updates.

## Future Enhancements

- Push notifications for customers when the application is closed.
- QR-based token check-in.
- Advanced analytics for service utilization and waiting-time trends.
- Production deployment with managed frontend and backend hosting.
- Automated integration and end-to-end testing.

## Author

**Shreya S Rai**

MCA Student | Software Development | MERN Stack | Python

[GitHub](https://github.com/ShreyaRai2004)

---

*QueueLess is a multi-sector digital queue management project developed to explore full-stack application development, real-time communication, authentication, database design, and practical service automation.*
