# What leaves the phone

TicketSplit keeps the bill on the phone. Three things ever leave it, and only these.

## The receipt photo: never

The receipt is read on the device (`modules/receipt-ocr`, ML Kit and Vision). The photo is not
uploaded anywhere.

## A table, when the host opens one (TSA-19)

The bill as it stands (title, people's names as the host typed them, lines and amounts) goes to
our server (`ticketsplit-server`) so the guests can claim their lines. It lives there until the
host closes the table or it expires (24 h), then it is deleted with everything it held. Whoever
has the table's link can see it: the code in the link is 128 random bits.

A guest who opens the link (TSA-21) sends the name they pick or type, and the lines they tick, to
the same table, with the same lifetime. Their browser keeps which seat is theirs (the person's id
and a token for this table) in localStorage, so reloading the page keeps it; no cookie is set, and
nothing else is stored.

## Crash reports and three counts (TSA-25, TSA-27)

Only builds given a PostHog key (`EXPO_PUBLIC_POSTHOG_KEY`) send anything; development builds and
forks of the repository send nothing. They go to PostHog's EU cloud
(`src/features/analytics/`):

- **Crashes**: a screen that fails to render, an uncaught exception, an unhandled promise
  rejection. The report carries the error and its stack, the app version, the device model and OS,
  and the phone's language and time zone.
- **Three events**, to measure the go-to-store metric in `ROADMAP.md`:

  | Event | When | Properties |
  | --- | --- | --- |
  | `session_created` | The host opens a table | number of lines, number of people |
  | `guest_opened` | A guest's page has loaded the table | none |
  | `guest_finished` | A guest confirms what they took | number of lines claimed |

What is never sent: names, amounts, bill titles, the table's code, the receipt, taps, screens,
session recordings or console logs. There are no person profiles (`personProfiles: 'never'`) and
no location (GeoIP off); PostHog keeps an anonymous id per install so a count is not inflated by
retries.
