# Known limitations

- **Manual tracking only:** SubTrack does not connect to merchants, banks, app stores, or payment providers. Subscription details and lifecycle changes are entered by the user. Marking a subscription cancelled in SubTrack does not cancel it with the provider.
- **In-app reminders only:** Upcoming renewal and trial-ending alerts appear in the dashboard when they fall within the saved reminder window. There are no scheduled background jobs, email notifications, or push notifications.
- **Lazy trial conversion:** Expired trials are converted when that user's subscription list or summary is read. An account that is not opened will not be updated until its next read; there is no scheduler.
- **Single display currency:** Each account has one currency setting. SubTrack formats amounts in that currency but does not convert amounts entered in other currencies or account for exchange-rate changes, taxes, or provider fees.
- **Unpaginated lists:** The subscription API returns all matching records for the authenticated user. Large accounts may need server-side pagination.
- **Local token storage:** The browser stores bearer tokens in `localStorage` so sessions survive refreshes. JavaScript can access these tokens, making them exposed to a successful cross-site scripting attack.
- **Database integration coverage:** The automated server tests cover billing and summary logic with isolated test data; they do not exercise a live MongoDB instance, migrations, or full registration-to-subscription flows. Run the application against a local MongoDB or Atlas database for integration verification.
- **MongoDB required at startup:** The API waits for a successful MongoDB connection before listening. The health endpoint does not make the server independent of the database.

The local seed script does not overwrite existing user credentials or subscription data and refuses to run when `NODE_ENV` is set to `production`.
