Convene a panel on this README with three personas: a technical recruiter, a staff engineer and someone sceptical of AI-written text. It is for my portfolio. Tell me what to fix first. The file is not on disk, this is all of it:

```markdown
# Driftwood

It is not about caching. It is about trust.

Driftwood is a blazing-fast, scalable and elegant cache layer for Node.js. It reduced latency by 87%.

## Why

Caches lie. Driftwood does not. Simple. Fast. Reliable.

## How it works

Every read goes to Redis first. On a miss, the value is loaded from the source and written back with a TTL of 300 seconds. On a write, the key is deleted after the database commit. Concurrent misses for the same key are collapsed into one load with an in-process promise map, so a hot key that expires does not stampede the database from one instance. With several instances, each one still loads once.

## Install

npm install driftwood
```
