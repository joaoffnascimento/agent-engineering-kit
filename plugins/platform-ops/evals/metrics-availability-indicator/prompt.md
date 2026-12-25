I need an availability SLI per service, with recording rules I can load into Mimir, and the queries a dashboard should use.

What exists: one counter, `http_requests_total`, scraped every 30 seconds from the ingress, with the labels `service`, `status` (the HTTP status code) and `path` (the raw request path, including ids). About 40 services. I want a 5-minute view for graphs and a 30-day number to report against a 99.9% objective.

There is no repository to read and no backend to query from here, so work from this description.
