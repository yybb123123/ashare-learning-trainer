# A-share Research Academy V4–V8

Entry: `t-lab/pro/index.html`. 24 V2 trade simulations + 36 V3 indicator/counterfactual lessons + 40 distinct V4–V8 decision case studies = 100 cases. The new 40 are interactive decision questions linked to 12 repeatable synthetic regime experiments, not 40 independent historical price sequences.

- V4: local data catalog, user-attested source and rights, structural OHLCV and complete 5-minute session checks. No verified historical minute dataset shipped.
- V5: four strategy hypotheses, 24 train-only combinations, chronological 60/40 independent restart, standard vs double cost, matching no-trade baseline. One completed pair per day; unclosed holdings marked to market. Simplified, no queue or company actions.
- V6: offline evidence tutor and optional authenticated DeepSeek endpoint. No API calls unless requested. Configure only on private server: `DEEPSEEK_API_KEY`, optional `DEEPSEEK_MODEL=deepseek-flash`. Existing SITE_USERNAME/SITE_PASSWORD remain required. No key in web source. Requests capped to 3/min and 30/day in process memory; provider billing still applies, restart resets limits. Use HTTPS for remote private deployment. Static Pages supports offline tutor only.
- V7: 20-question randomized practice exam from 40 new cases, explanations, wrong-answer review, local progress and exports.
- V8: local watch journal and read-only daily-market.json snapshot from existing workflow if available. No automatic private holdings upload. No live data or automatic order placement.

## Acquire data locally (provider/network/terms not verified end to end)
Install BaoStock in a virtual environment, confirm permitted use, then:
```sh
python3 -m venv .venv
source .venv/bin/activate
pip install baostock
python tools/fetch_tlab_baostock.py --code sh.600000 --start 2026-10-12 --end 2026-11-06 --out /tmp/tlab-600000.csv --confirm-data-rights
```
The CSV and metadata sidecar stay local. Import into V4 with the metadata fields. Provider API and availability may change; no results generated if fetch fails. Independently verify trading calendar, corporate actions, suspensions, coverage and rights before claiming real historical evidence.

## Test
```sh
npm test
python3 -m unittest discover -s tests -v
node --check t-lab/pro/app.js
```
No actual DeepSeek call in automated tests. Browser end-to-end and provider integration need verification. No financial or real brokerage API.
