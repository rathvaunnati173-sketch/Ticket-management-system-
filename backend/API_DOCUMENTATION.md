# Ticket Management System - API Documentation

## System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           TICKET MANAGEMENT SYSTEM                          │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐                      │
│  │    USER     │    │  ENGINEER   │    │    BOSS     │                      │
│  │   (Client)  │    │   (Admin)   │    │ (Super Admin)│                     │
│  └──────┬──────┘    └──────┬──────┘    └──────┬──────┘                      │
│         │                  │                  │                             │
│         └──────────────────┼──────────────────┘                             │
│                            │                                                │
│                   ┌────────┴────────┐                                       │
│                   │   REACT FRONTEND │                                       │
│                   │   (Zustand State)│                                       │
│                   └────────┬────────┘                                       │
│                            │ HTTP/REST                                      │
│         ┌──────────────────┼──────────────────┐                            │
│         │                  │                  │                            │
│  ┌──────┴──────┐    ┌──────┴──────┐    ┌──────┴──────┐                     │
│  │  /api/v1/   │    │  /api/v1/   │    │   /api/v1/  │                     │
│  │ auth/user   │    │ engineer/   │    │    boss/    │                     │
│  │ user/tickets│    │   tickets   │    │             │                     │
│  └──────┬──────┘    └──────┬──────┘    └──────┬──────┘                     │
│         │                  │                  │                            │
│         └──────────────────┼──────────────────┘                            │
│                            │                                                │
│                   ┌────────┴────────┐                                       │
│                   │ EXPRESS SERVER  │                                       │
│                   │  (Node.js)      │                                       │
│                   └────────┬────────┘                                       │
│                            │                                                │
│         ┌──────────────────┼──────────────────┐                            │
│         │                  │                  │                            │
│  ┌──────┴──────┐    ┌──────┴──────┐    ┌──────┴──────┐                     │
│  │  Middleware │    │ Controllers │    │    Models   │                     │
│  │  (Auth/Val) │    │  (Business) │    │  (Mongoose) │                     │
│  └──────┬──────┘    └──────┬──────┘    └──────┬──────┘                     │
│         │                  │                  │                            │
│         └──────────────────┼──────────────────┘                            │
│                            │                                                │
│                   ┌────────┴────────┐                                       │
│                   │    MONGODB      │                                       │
│                   │   (Database)    │                                       │
│                   └─────────────────┘                                       │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Database Schema Relationships

```
┌─────────────────┐         ┌─────────────────┐         ┌─────────────────┐
│      USER       │         │     TICKET      │         │     PROOF       │
├─────────────────┤         ├─────────────────┤         ├─────────────────┤
│ _id (PK)        │◄────────┤ user (FK)       │         │ _id (PK)        │
│ name            │         │ _id (PK)        ├────────►│ ticket (FK)     │
│ email           │         │ title           │         │ uploadedBy (FK) │
│ password        │         │ description     │         │ filename        │
│ role            │◄────────┤ assignedTo (FK) │         │ filePath        │
│ engineerStats   │         │ status          │         │ fileType        │
│ isActive        │         │ priority        │         │ isVerified      │
└─────────────────┘         │ category        │         └─────────────────┘
                            │ createdAt       │
                            │ metrics         │         ┌─────────────────┐
                            │ proofs [FK]     │────────►│ STATUS HISTORY  │
                            │ internalComments│         ├─────────────────┤
                            │ publicComments  │         │ _id (PK)        │
                            └─────────────────┘         │ ticket (FK)     │
                                    │                   │ previousStatus  │
                                    │                   │ currentStatus   │
                                    │                   │ changedBy (FK)  │
                                    │                   │ reason          │
                                    │                   └─────────────────┘
                                    │
                                    │                   ┌─────────────────┐
                                    └──────────────────►│  NOTIFICATION   │
                                                        ├─────────────────┤
                                                        │ _id (PK)        │
                                                        │ user (FK)       │
                                                        │ ticket (FK)     │
                                                        │ type            │
                                                        │ title           │
                                                        │ message         │
                                                        │ isRead          │
                                                        └─────────────────┘
```

## Status Workflow

```
                    ┌─────────┐
                    │  Open   │
                    └────┬────┘
                         │ Boss assigns
                         │ to engineer
                         ▼
                    ┌─────────┐
                    │ Assigned│
                    └────┬────┘
                         │ Engineer
                         │ starts work
                         ▼
                  ┌─────────────┐
                  │ In Progress │
                  └──────┬──────┘
                         │ Engineer
                         │ uploads proof
                         │ & resolves
                         ▼
                   ┌──────────┐
                   │ Resolved │
                   └────┬─────┘
                         │ User acknowledges
                         │ or Boss closes
                         ▼
                    ┌─────────┐
                    │ Closed  │
                    └─────────┘
```

## API Endpoints

### Authentication Routes (`/api/v1/auth/user`)

| Method | Endpoint | Description | Rate Limit |
|--------|----------|-------------|------------|
| POST | `/signup` | Register new user | 5/15min |
| POST | `/login` | Login user | 5/15min |
| POST | `/logout` | Logout user | None |
| GET | `/authCheck` | Verify authentication | None |

### User Ticket Routes (`/api/v1/user/tickets`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/create` | Create new ticket | User |
| GET | `/my-tickets` | Get user's tickets | User |
| GET | `/statistics` | Get user statistics | User |
| GET | `/:ticketId` | Get ticket details | User |
| POST | `/:ticketId/comments` | Add public comment | User |
| POST | `/:ticketId/acknowledge` | Acknowledge resolution | User |
| POST | `/:ticketId/rate` | Rate engineer | User |
| GET | `/:ticketId/proofs/:proofId/download` | Download proof | User |

### Engineer Routes (`/api/v1/engineer/tickets`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/assigned-tickets` | Get assigned tickets | Engineer |
| GET | `/:ticketId/details` | Get ticket details | Engineer |
| GET | `/statistics` | Get engineer stats | Engineer |
| POST | `/:ticketId/start` | Start working | Engineer |
| PUT | `/:ticketId/status` | Update status | Engineer |
| POST | `/:ticketId/proof` | Upload proof | Engineer |
| POST | `/:ticketId/internal-comment` | Add internal comment | Engineer |
| POST | `/:ticketId/reassign` | Reassign ticket | Engineer |

### Boss Routes (`/api/v1/boss`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/tickets` | Get all tickets | Boss |
| GET | `/tickets/:ticketId` | Get ticket details | Boss |
| POST | `/tickets/:ticketId/assign` | Assign to engineer | Boss |
| POST | `/tickets/:ticketId/close` | Close ticket | Boss |
| POST | `/tickets/:ticketId/comments` | Add comment | Boss |
| GET | `/engineers` | Get all engineers | Boss |
| GET | `/engineers/:engineerId/performance` | Engineer performance | Boss |
| PUT | `/engineers/:engineerId/availability` | Toggle availability | Boss |
| PUT | `/proofs/:proofId/verify` | Verify proof | Boss |
| GET | `/dashboard/statistics` | Dashboard stats | Boss |

### Notification Routes (`/api/v1/notifications`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/` | Get notifications | Any |
| GET | `/unread/count` | Get unread count | Any |
| GET | `/preferences` | Get preferences | Any |
| PUT | `/:notificationId/read` | Mark as read | Any |
| PUT | `/read/all` | Mark all read | Any |
| DELETE | `/:notificationId` | Delete notification | Any |

## Request/Response Examples

### Create Ticket
**Request:**
```json
POST /api/v1/user/tickets/create
{
  "title": "Laptop not turning on",
  "description": "My work laptop stopped working after the update yesterday",
  "category": "Hardware Issue",
  "priority": "High"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Ticket created successfully",
  "ticket": {
    "_id": "65abc123...",
    "title": "Laptop not turning on",
    "description": "My work laptop stopped working...",
    "category": "Hardware Issue",
    "priority": "High",
    "status": "Open",
    "user": "65abc000...",
    "createdAt": "2026-02-26T10:00:00.000Z"
  }
}
```

### Assign Ticket (Boss)
**Request:**
```json
POST /api/v1/boss/tickets/65abc123/assign
{
  "engineerId": "65def456...",
  "reason": "Hardware specialist needed"
}
```

### Upload Proof (Engineer)
**Request:**
```http
POST /api/v1/engineer/tickets/65abc123/proof
Content-Type: multipart/form-data

proof: [file]
description: "Replaced the battery, laptop now working"
```

## Error Response Format

```json
{
  "success": false,
  "message": "Error description",
  "errors": ["Detailed error 1", "Detailed error 2"],
  "stack": "Error stack trace (development only)"
}
```

## HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 429 | Too Many Requests |
| 500 | Internal Server Error |
