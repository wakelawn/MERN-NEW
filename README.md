# Assignment 7 — To-do list API plan

[Download the editable document](./Assignment-7.docx) or [view the PDF](./Assignment-7.pdf)

This design covers one personal list. The React app reads the list when it opens, sends changes as the user works and uses the returned task to refresh the screen. The URLs are proposed contracts. No API server is included for this assignment.

## CRUD overview

The example base URL is `https://todo.example/api/v1`. Append each path below to this URL. Requests with a body and responses with content use JSON.

| Operation | Method and path | Success |
| --- | --- | --- |
| Create | POST /tasks | 201 Created with the new task |
| Read list | GET /tasks | 200 OK with an array |
| Read one | GET /tasks/{id} | 200 OK with one task |
| Update | PATCH /tasks/{id} | 200 OK with the updated task |
| Delete | DELETE /tasks/{id} | 204 No Content |

## Add a task

POST /tasks accepts a required title and an optional description. The server trims the title, defaults description to an empty string and sets completed to false. The client sends only the fields the user entered.

```json
{"title":"Buy milk","description":"Two cartons"}
```

The database assigns the next identity value under a unique primary key. Two tasks can share a title and still be edited independently. The client cannot choose or change the ID.

The 201 response includes a Location header pointing to /api/v1/tasks/42 and the saved task shown below. The examples use 42 as the generated ID.

```json
{"id":42,"title":"Buy milk","description":"Two cartons","completed":false}
```

## Read the list or a single task

GET /tasks takes no body. It returns tasks in descending ID order so new items appear first. GET /tasks?completed=false shows pending tasks. Use true for finished tasks. An empty result returns 200 with [] so the app can show an empty list.

```json
[{"id":42,"title":"Buy milk","description":"Two cartons","completed":false}]
```

GET /tasks/42 takes no body and returns 200 with the single object shown in the creation response. This lets the edit screen load one task directly without downloading the whole list.

## Edit, complete or reopen a task

PATCH /tasks/42 accepts one or more of title, description and completed. Omitted fields keep their current values. To change the quantity, send the following body.

```json
{"description":"One carton"}
```

The 200 response contains the full updated task.

```json
{"id":42,"title":"Buy milk","description":"One carton","completed":false}
```

When the user checks the box, send {"completed":true}. To reopen it, send {"completed":false}. Sending the desired state makes repeated requests safe for the checkbox. The first request returns 200 with this body.

```json
{"id":42,"title":"Buy milk","description":"One carton","completed":true}
```

## Delete a task

DELETE /tasks/42 takes no body. The server removes that task and returns 204 with no response body. The app can then remove the row without parsing JSON. A second deletion returns 404 because the task is already gone.

## Errors and implementation challenges

Invalid input. Return 400 for malformed JSON, a blank title, a non-boolean completed value, an empty patch or unknown fields. Use a consistent error shape so the app can show a useful message.

```json
{"error":{"code":"INVALID_TITLE","message":"Enter a task title."}}
```

Missing tasks. Return 404 with code TASK_NOT_FOUND when a valid ID no longer exists. Refresh the list if another tab deleted the task. Unexpected server failures return 500 with code INTERNAL_ERROR and a generic message.

Concurrent edits. Two tabs could overwrite the same field. A future version could compare a task version before saving and ask the user to reload if it has changed.

Duplicate submissions. A timeout can hide a successful creation. Reusing a request key on retries would let the server return the original task instead of inserting a duplicate.

Private lists. If accounts are added, scope every read and write to the signed-in owner. A task ID alone does not establish ownership.

[Previous assignment — Node.js server](https://github.com/wakelawn/MERN-NEW/tree/assignment-6-node-server)
