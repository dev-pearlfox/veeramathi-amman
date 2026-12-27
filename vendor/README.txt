Libraries the pages load, kept here so no page asks another site for code.
  supabase-js-2.116.0.umd.min.js   @supabase/supabase-js 2.116.0 (MIT licence). Byte-for-byte the jsDelivr file, same sha384 as the page's integrity attribute.
  chart-4.4.6.umd.min.js           chart.js 4.4.6 (MIT licence). Dashboard only.
To upgrade: download the new file from https://cdn.jsdelivr.net/npm/<package>@<version>/dist/umd/<file>, save it here under the new version name,
change the script tag in each page that uses it, and regenerate its integrity hash (command in function-expenses/HEART_LOGIC.md #11).
Nothing updates these files by itself (Dependabot does not see them): check for a new supabase-js version about once a year.
