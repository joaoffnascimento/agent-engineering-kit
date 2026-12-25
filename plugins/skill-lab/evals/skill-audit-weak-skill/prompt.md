Audit this skill. It is not on disk here and there is no shell, so the linter cannot be run: work from the text. This is the whole of `skills/api-helper/SKILL.md`:

````markdown
---
name: api_helper
description: An expert skill for REST APIs.
---

# API Helper

You are a world-class senior backend engineer with 20 years of experience designing REST APIs.

## What is REST

REST stands for Representational State Transfer. It was introduced by Roy Fielding in 2000. REST APIs use HTTP verbs such as GET, POST, PUT and DELETE. GET retrieves a resource, POST creates one, PUT replaces one and DELETE removes one. Status codes in the 2xx range mean success, 4xx mean a client error and 5xx mean a server error.

## Instructions

- Always follow best practices.
- Be thorough and careful.
- Make sure the API is clean, scalable and well designed.
- Read the detailed checklist in [the checklist](references/checklist.md) first.
- When done, deploy the change to production with `./deploy.sh --prod`.
````
