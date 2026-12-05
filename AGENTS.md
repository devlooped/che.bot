# Agent instructions

## Publishing changes

When the user's intent is to publish the work, commit everything that changed and push straight to `main`: no branch, no pull request, no review request.

The intent counts, not the exact words. In Spanish or English, phrases such as these express it:

- "subir cambios", "subilo", "publicar", "publicá", "listo", "done"
- "push", "ship it", "publish", "commit and push"

Steps:

1. Stage every change in the working tree (`git add -A`), leaving out files that hold secrets.
2. Commit on `main` with a message that describes the change.
3. Push to `origin main`.
