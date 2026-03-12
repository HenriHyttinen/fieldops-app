# Demo Walkthrough

## Goal

This document is a short presentation flow for showing the current FieldOps MVP.

## Before You Start

- start the project with Docker
- open `http://localhost:5173`
- keep `http://localhost:8000/docs` available in another tab if you want to show the API

Demo accounts:
- `admin@fieldops.local` / `AdminPass123!`
- `operator@fieldops.local` / `UserPass123!`

## Suggested Flow

1. Sign in as `admin@fieldops.local`
2. Open the dashboard and show the seeded metrics and category breakdown
3. Open observations and select an existing observation from the list
4. Edit status or priority in the detail panel and save the change
5. Return to the dashboard or task list to show how the data updates
6. Open tasks and show due dates, assignees, and status changes
7. Sign out and log in as `operator@fieldops.local`
8. Show the narrower role-based view compared to the admin account

## Talking Points

- observations, tasks, and dashboard metrics are backed by the same API
- the app uses JWT authentication and role-aware access control
- the current implementation focuses on a realistic MVP workflow instead of broad feature count
- the seeded data makes the project easy to run and present without manual setup
