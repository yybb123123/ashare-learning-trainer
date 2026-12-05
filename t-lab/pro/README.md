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

## AI导师 V8.1（私有服务器）
打开 `/t-lab/tutor/`，支持五种模式、最多最近四轮上下文、当前可见训练信息、Token用量报告、手动导出。每次发送需同意数据发送；不要输入真实账户、API密钥或个人持仓。默认 `deepseek-flash`、非思考模式、每次最多1200输出Token；3次/分钟、30次/日为进程内上限，重启会重置。服务端不会主动保存聊天，供应商处理仍依其政策。静态 GitHub Pages 无法运行 Node 后端；只可用离线提示。

### Mac 本机启动（zsh）
在克隆后的仓库根目录执行，密钥与密码使用终端隐藏输入：
```zsh
export SITE_USERNAME=sam
read -s 'SITE_PASSWORD?请输入至少16字符的站点密码：'; echo
export SITE_PASSWORD
read -s 'DEEPSEEK_API_KEY?请输入DeepSeek API Key：'; echo
export DEEPSEEK_API_KEY
export DEEPSEEK_MODEL=deepseek-flash
npm start
```
浏览器打开 http://localhost:3000/t-lab/tutor/ 并输入站点用户名和密码。服务器现有监听地址为0.0.0.0，局域网可访问；仅可信网络使用，远程部署务必HTTPS及防火墙。不要提交密钥，不要在GitHub Pages写入密钥。私有托管时通过服务的环境变量配置上述值，并重新部署。实际API调用须由拥有密钥的用户验证。
