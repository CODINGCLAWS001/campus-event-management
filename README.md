# Campus Flow

Campus Flow is a polished event planning workspace for campus communities. It helps organizers publish events, keep an attendee list, and record check-ins from one responsive dashboard.

> **Demo status:** this is a client-side prototype. It has no server, sign-in, shared database, or access controls. Sample events and attendee records are fictional. Data you enter stays in the current browser profile.

## What you can do

- See upcoming events, registrations, seat occupancy, and check-in progress at a glance.
- Create, edit, publish, save drafts, search, filter, and delete events.
- Track event category, date, time, location, capacity, and description.
- Add attendees, catch duplicate email addresses, and prevent registrations after an event is full or over.
- Mark arrivals from an event roster or the campus-wide attendee list.
- Export an event’s attendee roster as a CSV file.
- Review registration and attendance summaries by event and category.
- Use the layout on desktop, tablet, and mobile screens.

## Run it locally

You’ll need Node.js 20.19+ or 22.12+, and npm.

```bash
git clone https://github.com/CODINGCLAWS001/campus-event-management.git
cd campus-event-management
npm ci
npm run dev
```

Open the local URL Vite prints in your terminal. To create and preview a production build:

```bash
npm run build
npm run preview
```

You can run the lint checks with:

```bash
npm run lint
```

## Live demo on GitHub Pages

The repository includes a GitHub Actions workflow that builds and deploys the static app to:

<https://codingclaws001.github.io/campus-event-management/>

To turn publishing on, open the repository on GitHub and select **Settings → Pages → Build and deployment → Source → GitHub Actions**. After the deployment workflow finishes successfully, the link above opens the live demo. Future pushes to `main` deploy automatically.

## Demo data and privacy

The first visit starts with fictional sample events and addresses on `example.edu`. Use **Reset sample data** in the bottom-right corner to restore those examples. Events, names, and email addresses are stored in the browser’s `localStorage`; they are not sent to a server. Clearing site data in your browser removes them. CSV exports include attendee names and email addresses.

This demo is not suitable for sensitive student data or live event operations. A production version needs a secure backend, authentication, permissions, backups, and a privacy review.

## Contributing

Bug reports and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first. Please use fictional details in issues and screenshots.

## License

Released under the [MIT License](LICENSE).
