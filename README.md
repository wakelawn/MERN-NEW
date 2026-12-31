# Daylist — MERN to-do app

[Open the hosted demo](https://daylist-wakelawn.onrender.com) · Temporary data, manual deployments.

Create, edit, complete, reopen and delete tasks. Search titles and notes or filter by status. Express serves the React build and JSON API on one origin.

## Run locally

Install Node.js 22.24+ and start MongoDB locally, or use a MongoDB Atlas database.

```bash
git clone --branch assignment-8-mern-todo https://github.com/wakelawn/MERN-NEW.git
cd MERN-NEW
npm ci
cp .env.example .env
npm run build
npm start
```

Open [localhost:3000](http://localhost:3000). Rebuild after editing the frontend.

- `MONGODB_URI` defaults to `mongodb://127.0.0.1:27017/daylist`. For Atlas, include the database name in the URI and allow network access from the server. Keep credentials in .env or the hosting provider's environment settings.
- `PORT` defaults to 3000. Render supplies it automatically.

## Part 1 — Express and MongoDB

[Routes](api/routes.js) dispatch requests to [controllers](api/controller.js) for validation. The [service](api/service.js) performs database operations. MongoDB assigns ObjectIds, returned as string IDs. All paths below use the prefix `/api/v1`.

| Request | Result |
| --- | --- |
| GET /tasks?q=milk&completed=false | 200 with matching tasks, newest first. Both filters are optional. |
| POST /tasks | 201 with the created task and a Location header |
| GET /tasks/:id | 200 with one task |
| PATCH /tasks/:id | 200 with the updated task |
| DELETE /tasks/:id | 204 with no body |

Example POST body

```json
{"title":"Buy milk","description":"Two cartons"}
```

A title is required (1–120 characters). Notes are optional (up to 1,000 characters). Completion defaults to false. PATCH accepts any nonempty subset of those fields, for example `{"completed":true}`. Invalid input returns 400, missing tasks return 404 and database failures return 500.

## Part 2 — React integration

- **Stale search results.** The [React client](client/main.jsx) debounces search and aborts obsolete requests. After each successful change it reloads the current view from MongoDB.
- **Accidental overwrites.** The service uses an atomic partial update so checking a box leaves the title and notes intact.
- **Visitor isolation.** An anonymous HTTP-only cookie scopes every database query. Use the same browser or Postman cookie jar throughout. Clearing cookies loses access to that list. This demo has no accounts or cross-device sync.

## Testing

Import the [Postman collection](tests/Daylist.postman_collection.json) and run it in order with cookies enabled. Its base variable points to the local API. It creates and deletes a sample task.

`npm test` runs the collection through Newman against a disposable MongoDB instance. The first run downloads MongoDB. Run `BROWSER_TEST=1 npm test` after building to include the mobile UI test with installed Chrome. On newer Ubuntu releases set `MONGOMS_DISTRO=ubuntu-22.04` if binary detection fails.

Local checks passed for 15 requests and 20 assertions, plus mobile CRUD, filtering, search, reload and separate browser sessions.

## Render deployment

Use a Node web service with build command `bash deploy/build.sh` and start command `bash deploy/start.sh`. Set MONGODB_URI before building for durable storage. Without it, the scripts run a temporary local MongoDB on the free service. Tasks can disappear on restart, spin-down or redeployment. Use sample data only.
