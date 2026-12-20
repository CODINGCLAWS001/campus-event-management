# Campus Event Manager

A simple workspace for organizing campus events, managing registrations, and recording attendance.

> This project is an early, local-first demo. The starter events and attendee records are sample data. New events and attendee details are saved in the current browser only.

## Features

- Create, edit, publish, draft, and delete campus events.
- Set each event’s category, time, location, description, and capacity.
- Add attendee registrations and prevent duplicate email addresses for an event.
- Track check-ins and view registration and attendance summaries.
- Search events and filter by upcoming, past, or draft status.
- Export an event’s attendee list as CSV.
- Responsive layout for desktop and mobile screens.

## Run locally

**Requirements:** Node.js 20.19+ or 22.12+, and npm.

```bash
npm ci
npm run dev
```

Open the local URL shown in the terminal. To create a production build:

```bash
npm run build
npm run preview
```

## Data and limitations

This version uses browser `localStorage`; it has no server, authentication, shared database, or role permissions. Event data is available only in the browser profile where it was entered. Attendee names and email addresses are stored locally and included in CSV exports. Do not use this demo for sensitive student information or a real production registration system.

The initial dashboard is populated with clearly labeled sample events and sample attendee records. Replace or delete those records when trying the app with your own non-sensitive data.

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Please include clear reproduction steps for bug reports and avoid submitting real attendee information in issues or screenshots.

## License

Campus Event Manager is released under the [MIT License](LICENSE).
