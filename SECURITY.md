# Security Policy

## Reporting a vulnerability

Please **do not open a public issue** for security problems.

Instead, use GitHub's private reporting: open the **Security** tab of this repository and choose **Report a vulnerability**. Include what you found, how to reproduce it, and what you think the impact is.

You can expect an acknowledgement within a few days. Once the problem is fixed, we're happy to credit you if you'd like.

## What's in scope

- The API in `server/` (sign-up, sign-in, sessions, saved creations)
- Anything that could expose another user's data or account

## Good to know

Passwords are salted and hashed with scrypt, sessions use signed HttpOnly cookies, and image, video and webcam conversion happens in the browser and is never uploaded.
