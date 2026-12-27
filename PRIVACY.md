# Privacy note

Sri Veeramathi Amman Thunai committee site. For the committee and for any family who asks what is kept about them.

## What is kept

- **Families on the roll:** the head's name, the family members' names, the postal address, mobile numbers, and the roll number.
- **Money:** each function's donations and receipts (who paid, how much, when, which receipt number), and the function's expenses.
- **Changes:** a log of who changed what, so a mistake can be found and undone. It keeps the old and the new value of a changed field, so it can hold an old phone number or address. **The log is kept for 90 days**, then deleted.

Nothing is collected for any other purpose. No adverts, no analytics, no tracking. The pages load their fonts and libraries from our own site, and no outside site is called except our own database.

## Who can see it

- **Committee:** two shared logins (Accounts, and Admin). Anyone with a login sees every family. Log out on a shared phone. Pages sign out by themselves after 30 quiet minutes (Admin: 15).
- **Families, on the Noticeboard:** a member who types their registered mobile number sees their own entries, plus the names and payment amounts of the latest two functions. Phone numbers are never shown there. The Gallery photos are open to anyone.
- **Anyone else:** nothing. The data is not on the public website; the repository holds no family data.

## Where it lives

- **Database:** Supabase, in Mumbai. Access is only through the committee logins and the one Noticeboard lookup.
- **Website:** Cloudflare Pages.
- **Backup:** a nightly copy of all tables, encrypted, stored in the owner's Koofr folder. It holds the same data as the database, including the last 90 days of the change log, so it is kept as carefully. Old copies are deleted by hand now and then.
- **WhatsApp:** when the committee sends a receipt or notice on WhatsApp, that message goes through WhatsApp.

## How long

Family details stay while the family is on the roll. Payment records stay as the temple's accounting history. The change log is 90 days.

## Asking about your data

Ask the committee secretary. A family can ask what is held about it, ask for a correction, or ask for a phone number or address to be removed. Corrections are made in the Members page. A removal does not erase past receipts, because those are accounts of money that was paid.

## Keeping it small

- Do not copy the member list into chats, spreadsheets or screenshots.
- Do not put real names or numbers into this repository, its issues or its commit messages.
- A lost or stolen phone that was logged in: tell the committee, who will change the shared password.
