#!/usr/bin/env python3
"""Fetch unadjusted 5-minute BaoStock data locally. No automatic publication."""
import argparse, csv, datetime as dt, json, pathlib, re, sys
from math import isfinite

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--code",required=True,help="sh.600000 or sz.000001")
    p.add_argument("--start",required=True)
    p.add_argument("--end",required=True)
    p.add_argument("--out",required=True,type=pathlib.Path)
    p.add_argument("--confirm-data-rights",action="store_true")
    a=p.parse_args()
    if not a.confirm_data_rights: p.error("Confirm the provider's data use terms first.")
    if not re.fullmatch(r"(sh|sz)\.\d{6}",a.code): p.error("Use a Shanghai/Shenzhen stock code.")
    start,end=dt.date.fromisoformat(a.start),dt.date.fromisoformat(a.end)
    if not 0 <= (end-start).days <= 60: p.error("Use a date span of at most 60 days.")
    if a.out.suffix.lower()!=".csv" or a.out.exists() or a.out.with_suffix(".meta.json").exists(): p.error("Use a new .csv path.")
    import baostock as bs
    login=bs.login()
    if login.error_code!="0": raise RuntimeError("BaoStock login: "+login.error_msg)
    rows=[];last=""
    try:
        rs=bs.query_history_k_data_plus(a.code,"date,time,code,open,high,low,close,volume,adjustflag",start_date=a.start,end_date=a.end,frequency="5",adjustflag="3")
        if rs.error_code!="0": raise RuntimeError(rs.error_msg)
        while rs.next():
            d,t,code,o,h,l,c,v,adj=rs.get_row_data()
            if code!=a.code or adj!="3" or not re.fullmatch(r"\d{14,17}",t): raise ValueError("Unexpected provider data.")
            stamp=dt.datetime.strptime(t[:12],"%Y%m%d%H%M")
            if stamp.date().isoformat()!=d or not start<=stamp.date()<=end: raise ValueError("Date mismatch")
            ts=stamp.strftime("%Y-%m-%d %H:%M")
            hm=ts[-5:]
            if ts<=last or stamp.minute%5 or not ("09:35"<=hm<="11:30" or "13:05"<=hm<="15:00"): raise ValueError("Unexpected time: "+ts)
            o,h,l,c,v=map(float,(o,h,l,c,v))
            if not all(map(isfinite,(o,h,l,c,v))) or min(o,h,l,c)<=0 or h<max(o,c) or l>min(o,c) or v<0: raise ValueError("Invalid OHLCV")
            # No queue/limit-order fill inference; zero volume is blocked.
            rows.append([ts,o,h,l,c,v,int(v>0)]);last=ts
        if rs.error_code!="0": raise RuntimeError(rs.error_msg)
    finally: bs.logout()
    if not 48<=len(rows)<=3000: raise ValueError("Expected 48–3000 rows for local browser import.")
    a.out.parent.mkdir(parents=True,exist_ok=True)
    with a.out.open("x",encoding="utf-8",newline="") as f:
        w=csv.writer(f);w.writerow(["timestamp","open","high","low","close","volume","tradable"]);w.writerows(rows)
    meta={"symbol":a.code.split(".")[1],"source":"https://www.baostock.com/","retrievedAt":dt.datetime.now(dt.timezone.utc).isoformat(),"adjustment":"unadjusted","frequency":"5m","verification":"provider response + structural validation only","rows":len(rows),"start":rows[0][0],"end":rows[-1][0],"warning":"Check license, corporate actions, gaps, trading calendar and execution restrictions independently. Nonzero volume is not proof your order would fill."}
    a.out.with_suffix(".meta.json").write_text(json.dumps(meta,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps(meta,ensure_ascii=False))

if __name__=="__main__":
    try: main()
    except Exception as e: print(str(e),file=sys.stderr);sys.exit(1)
