# Authorizing apps

When you sign in from the Driverforge CLI, the controller agent or an AI tool
connected through the MCP server, Driverforge asks whether to let that app use
your account. This page explains what that screen is asking.

## What OAuth is

OAuth lets an app act for you without ever seeing your password. You sign in on
Driverforge, Driverforge asks you to approve the app, and the app receives a
token that carries only what you approved. You can read the
[OAuth 2.0 overview](https://oauth.net/2/) for the standard itself.

## What the screen asks

The screen names the app and lists what it is asking for, in groups.

| Group | What it means |
| --- | --- |
| Your account | The app can confirm who you are, and see your name, profile picture and email address. |
| Driverforge | The app can use Driverforge for you, with access to your organizations and their data. For the controller agent, this is limited to registering the controller with your account. |
| Sign-in | The app can stay signed in without asking you again. |

The app can only do what you could do yourself. Your role in each organization
still decides what you can see and change.

## Allow or deny

Only allow a sign-in you started yourself. If you didn't run `driverforge login`
or connect a tool a moment ago, choose **Deny**.

- **Allow** completes the sign-in. Driverforge remembers your answer for an hour,
  so signing in again within that time doesn't ask twice.
- **Deny** stops the sign-in. The app is told you refused and receives nothing.
