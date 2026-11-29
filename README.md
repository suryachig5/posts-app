# Posts App

A responsive React and TypeScript app for browsing posts, reading comments, and saving favorites. Search by text or filter by author. Open any post to read its full discussion.

## Tech stack

| Area    | Technology                                                        |
| ------- | ----------------------------------------------------------------- |
| UI      | React, TypeScript, React Router                                   |
| API     | Axios, JSONPlaceholder                                            |
| State   | TanStack Query for server data, Zustand for filters and favorites |
| Styling | SCSS modules, shared design tokens, Lucide icons                  |
| Tooling | Vite, ESLint, Prettier                                            |
| Testing | Vitest, React Testing Library, jsdom                              |

## Run locally

Requires Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

| Command                 | What it does                                           |
| ----------------------- | ------------------------------------------------------ |
| `npm run lint`          | Checks the source with ESLint                          |
| `npm run lint -- --fix` | Sorts imports and applies other available ESLint fixes |
| `npm run format:check`  | Checks formatting with Prettier                        |
| `npm run format`        | Applies Prettier formatting                            |
| `npm run typecheck`     | Runs TypeScript checks                                 |
| `npm run build`         | Type-checks the app and builds it to `dist/`           |
| `npm run preview`       | Serves the production build locally                    |

## Source layout

| Folder            | What lives there                                                    |
| ----------------- | ------------------------------------------------------------------- |
| `src/routes/`     | Route definitions and loading fallbacks                             |
| `src/pages/`      | Feed and post detail screens                                        |
| `src/components/` | Shared UI, including post cards, filters, and loading skeletons     |
| `src/hooks/`      | Feed and detail queries, pagination, and cache reuse                |
| `src/api/`        | Axios requests and shared query keys                                |
| `src/helpers/`    | API response parsers, comment batch options, and feed display logic |
| `src/constants/`  | API URL, query timings, and feed limits                             |
| `src/store/`      | Zustand stores for search, filters, and saved posts                 |
| `src/styles/`     | Shared design tokens and base styles                                |
| `src/test/`       | Shared test setup, fixtures, and query helpers                      |

## How the app works

### Feed, search, and filters

The feed loads 15 posts at a time and loads another page as you approach the end of the list. Search and author filtering run on the server in All Posts. The app waits briefly after you stop typing before requesting the first page of results. Each search and author combination has its own query cache entry.

The author picker uses the shared user directory, so it can list authors outside the loaded pages. In Favorites, it lists authors with saved posts. Search and filters stay in memory across route changes and leave the URL unchanged. A full reload resets them.

### Comment counts and post details

After each post page loads, the feed requests comments for that page's posts using repeated `postId` parameters. It groups the response by post ID to get the counts shown on the cards.

Post details load the article and its comments independently. Each completed comment batch fills the cache for every requested post's thread. The detail page uses that per-post cache and can fetch the thread independently when it needs to. When you open a detail URL with an empty cache, the app fetches the selected post, its comments, and the shared user directory.

### Favorites

You can favorite a post from the feed or the detail page. Favorites are stored in `localStorage` with the full post and its last known comment count once available. The feed previews up to four recently saved posts. **View all favorites** switches to the Favorites filter, where search and author filtering run locally.

A saved comment count is available immediately on reload. Favorite counts use a five-minute freshness window. While a stale count refreshes, the app keeps showing the last saved value.

### API validation

API functions validate Axios responses before returning data to the query cache. Malformed responses follow the same error and retry paths as failed requests.

## Code conventions

Declare component prop types after imports and before the component. Keep helper-only types near the helpers that use them. Keep the main JSX return easy to find, and use early returns for distinct loading, empty, or error states where they improve readability.

ESLint groups React runtime imports before other third-party runtime imports. Type-only imports have their own group, followed by CSS and SCSS imports. Run `npm run lint -- --fix` to apply the import order.

## Design decisions

- **Filters live in Zustand, not the URL.** Typing and filtering don't touch
  browser history, which keeps Back predictable. The cost is that filtered views
  can't be shared. If that becomes a requirement, the URL would own search and
  filters, and Zustand would keep favorites.
- **Favorites store the whole post.** They load instantly with no feed request,
  but the saved title and body can go stale. That's fine for JSONPlaceholder's
  static data. With a real backend I'd store IDs and fetch the posts.
- **Comment counts come from batched requests.** JSONPlaceholder has no
  `commentCount`, so I fetch comments for each page's posts and count them. This
  downloads comment bodies just to count them. With my own backend, each post would
  include its count and the detail page would load only its own thread.
- **Pagination falls back when headers are missing.** The feed reads
  `X-Total-Count` when it's available and otherwise treats a full page as a sign
  that more posts exist.

## Tests and CI

Vitest uses the app's Vite config, including the React plugin and SCSS module handling. Component and hook tests use React Testing Library in jsdom.

| Command                 | What it does                                                                                   |
| ----------------------- | ---------------------------------------------------------------------------------------------- |
| `npm test`              | Runs the test suite once                                                                       |
| `npm run test:watch`    | Reruns affected tests as files change                                                          |
| `npm run test:coverage` | Runs the suite and enforces 95% global coverage for branches, functions, lines, and statements |

GitHub Actions runs a clean install, formatting checks, lint, coverage, and the type-checked production build on pull requests and pushes to `main`.
