---
description: "Anvil, Driverforge's web app: how it's organised around your organization, the dashboard, live streaming, keyboard shortcuts, and where you manage projects, members, devices and billing."
---

import Screenshot from '@site/src/components/Screenshot';

# Overview

[Anvil](https://dev.driverforge.com) is Driverforge's web app. It's where your
drivers' telemetry lands, and where you manage everything around them: your
organization and the people in it, the projects your drivers report to, the
controllers you deploy to, and your plan.

## How Anvil is organised

Your [organization](/platform/organizations) is the scope you work in. Everything you open (the dashboard, events, logs, errors) covers the whole organization by default, and a [project](/platform/projects) is a **filter** you apply on top rather than a place you navigate into. If you've used Sentry, this will feel familiar.

That means one stream per view instead of one per driver: you can watch every driver in the organization at once, then narrow to a single project when you want to focus. Each row carries a small badge naming the project and platform it came from, so a merged stream still tells you where each item originated.

### The sidebar

The left sidebar is the same on every page:

- At the **top**, the organization you're currently in. Click it to switch organizations or add a new one.
- **Dashboard**, your organization's activity at a glance.
- **Build**, the three data views: [Events](/debug/events), [Logs](/debug/logs), and [Errors](/debug/errors).
- **Manage**, shortcuts to [Projects](/platform/projects) and [Devices](/platform/devices), plus **Settings** for everything else.
- At the **bottom**, your user menu: your own account settings, the light/dark theme, keyboard shortcuts, and links to the docs, community, and changelog.

Opening **Settings** swaps the sidebar for the settings sections (Organization, Manage, Third Party Access, and Billing), with a **Back to _your organization_** link at the top to return. You're either in the app or in settings; there are no nested layers of settings to get lost in.

### The filter bar

Above the dashboard and each of the three data views sit two controls:

- The **project filter**, which narrows the view to one or more projects. Leaving everything selected (the default) shows the whole organization. Your selection is held in the page URL, so a filtered view is a link you can share. The dropdown also has a **New project** row, which is the quickest way to create one.
- The **time range**, covering 15 minutes through to 90 days, clamped to your [plan](/platform/plans)'s retention window, along with the pause button for the live stream.

## The dashboard

The dashboard is the organization's bird's-eye view, covering whatever the project filter has in scope:

- **Events**, **Logs**, and **Errors** totals for the selected time range, each with a sparkline and a change indicator against the previous period.
- **Recent Activity**, the latest errors and events as they arrive.
- **Top Errors**, ranked by occurrence count.
- **People**, **Projects**, and **Platforms** panels summarising the organization itself.

<Screenshot name="org-dashboard" alt="Organization dashboard" />

If you narrow the filter to a single project that has never received data, the dashboard shows that project's setup instructions instead of empty tiles, complete with its project token. It reverts to the usual dashboard as soon as data starts flowing.

## Real-time streaming

All three views stream in via WebSocket. You can pause the stream to inspect something, and a badge shows how many items are buffering while paused. Click play to flush the buffer and resume.

## Keyboard shortcuts

Press `?` anywhere in Anvil for the full list. The essentials:

| Keys | Action |
|------|--------|
| `?` | Show keyboard shortcuts |
| `1` `2` `3` `4` | Dashboard, Events, Logs, Errors |
| `j` / `k` (or `↓` / `↑`) | Move through the list |
| `Enter` | Open the selected item |
| `Esc` | Close a drawer or dialog |
| `Ctrl+Alt+1` … `Ctrl+Alt+8` | Jump to a time range, 15 minutes through 30 days |
| `Ctrl+Alt+L` | Play or pause the live stream |

On macOS, `Ctrl+Alt` is shown as `⌃⌥`.

## Managing your workspace

Everything around your drivers is managed here:

- [Organizations](/platform/organizations), your top-level workspace, with [members & roles](/platform/members)
- [Your account](/platform/account), your personal login, separate from any organization
- [Projects](/platform/projects), one per driver, each with its own [project token](/platform/project-tokens)
- [Devices](/platform/devices), the controllers you deploy to
- [Subscription](/platform/subscription) and [payment](/platform/billing), covering your [plan](/platform/plans), usage, and cards
