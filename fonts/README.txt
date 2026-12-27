The web fonts the pages use, kept here so no visitor's address is sent to Google.
Inter, Poppins, Noto Sans Tamil, Noto Serif Tamil: all SIL Open Font License 1.1 (free to host and share).
Each page loads one css file (dashboard, accounts, members, missing-phones, noticeboard) with exactly the weights it used before.
To add a weight or a family: edit PAGES in scripts/fetch-fonts.py, run  python3 scripts/fetch-fonts.py , bump the ?v= on that page's font link, commit.
