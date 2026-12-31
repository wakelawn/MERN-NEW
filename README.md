# Assignment 6 · A simple Node.js web server

Fold Laundry is a sample laundry website served by Node’s built-in `http` module. Each page has its own HTML file and shares a [responsive stylesheet](./style.css). Prices and contact details are fictional.

## Run locally

Use Node.js 22 and npm. No package installation is required.

```bash
git clone --branch assignment-6-node-server https://github.com/wakelawn/MERN-NEW.git
cd MERN-NEW
npm start
```

Open [localhost:3000/home](http://localhost:3000/home). To use another port on Linux or macOS, run `PORT=8080 npm start`.

## How the server works

[server.js](./server.js) creates an HTTP server and looks up the requested path in a map after removing the query string. Only listed files are available. The server reads each file asynchronously with `fs/promises`, sets the content type and length, and sends the response. A HEAD request returns headers only.

| Route | Response | Status |
| --- | --- | --- |
| `/` or `/home` | Laundry overview | 200 |
| `/about` | How the shop handles garments | 200 |
| `/services` | Services and prices | 200 |
| `/contact` | Address, opening hours and email | 200 |
| `/style.css` and `/laundry-hero.webp` | CSS and illustration | 200 |
| Any unknown path, such as `/missing` | [Custom error page](./pages/404.html) with a link home | 404 |

Methods other than GET and HEAD receive 405 with an Allow header. If a file cannot be read, the server logs the error and returns 500 without exposing internal details.

## Test results

Run `npm test` to start a temporary server on an available port and run the [HTTP tests](./server.test.js). The [saved test log](./route-log.txt) shows the results for pages, assets, query strings, missing routes and HTTP methods.

Select a path to view its screenshot captured in Chrome on port 3000.

| Path | Browser title |
| --- | --- |
| [/home](./screenshots/home.png) | Neighbourhood laundry &#124; Fold Laundry |
| [/about](./screenshots/about.png) | About us &#124; Fold Laundry |
| [/services](./screenshots/services.png) | Services &#124; Fold Laundry |
| [/contact](./screenshots/contact.png) | Contact &#124; Fold Laundry |
| [/missing](./screenshots/404.png) | Error 404 &#124; Fold Laundry |

[Previous assignment · React custom hooks](https://github.com/wakelawn/MERN-NEW/tree/task-5-usefetch)
