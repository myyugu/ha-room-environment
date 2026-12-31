"""Independent strategy runtime and HA-verified reduced-demand intervals."""
from datetime import datetime, time, timedelta
from math import isfinite

MAX_GAP=90
# Bound deferred credit while waiting for a distinct HA report. Never extend
# past the last corroborated endpoint; this is not device-origin evidence.
REPORT_GAP=300


def split_days(start,end,zone):
    while start<end:
        day=datetime.fromtimestamp(start,zone).date()
        midnight=int(datetime.combine(day+timedelta(days=1),time.min,tzinfo=zone).timestamp())
        stop=min(end,midnight)
        if stop<=start:
            raise ValueError("invalid day boundary")
        yield day.isoformat(),stop-start
        start=stop


def finite(v):
    return type(v) in (int,float) and isfinite(v)


def strategy_eligible(row):
    mode=row.get("mode")
    return (not row.get("observe") and row.get("status") in ("active","issue")
            and row.get("regulating") is True and row.get("eco") is True
            and all(finite(row.get(k)) for k in ("base","target","setting","temp"))
            and mode in ("heat","cool") and (-1 if mode=="heat" else 1)*(row["target"]-row["base"])>0
            and row.get("presence")=="off"
            and not row.get("protected") and mode in ("heat","cool")
            and not row.get("frozen") and not row.get("superseded") and not row.get("eco_control_interrupted")
            and row.get("power_guard",{}).get("phase")!="locked"
            and (not row.get("requires_rh",mode=="cool") or finite(row.get("rh"))))


def eligible(row):
    # Separate same-state comfort-reference evidence. An HA report is not
    # a physical setpoint acknowledgement and gives no measured energy data.
    return (strategy_eligible(row) and row.get("status")=="active"
            and row.get("eco_effective") is True and finite(row.get("comfort_reference"))
            and (-1 if row["mode"]=="heat" else 1)*(row["setting"]-row["comfort_reference"])>1e-5
            and row.get("hvac_action","unsupported") in (
                "unsupported","idle","heating" if row["mode"]=="heat" else "cooling")
            and not row.get("delivery_issue") and not row.get("temperature_pending"))


class Ledger:
    def __init__(self,db):
        self.db=db
        self.anchor={}
        self.strategy_anchor={}
        # Last accepted HA report for the current binding. Independent of
        # interval anchors: a pause, regression or failed sample clears
        # continuity but cannot make an older cached report valid again.
        # Process restart deliberately discards all in-memory evidence.
        self.report_highwater={}
        for prefix in ("eco","eco_strategy"):
            db.execute(f"""CREATE TABLE IF NOT EXISTS {prefix}_daily(
                room TEXT NOT NULL, day TEXT NOT NULL, seconds INTEGER NOT NULL,
                PRIMARY KEY(room,day))""")
            db.execute(f"""CREATE TABLE IF NOT EXISTS {prefix}_watermark(
                room TEXT PRIMARY KEY, stamp INTEGER NOT NULL)""")

    def forget(self,key):
        self.anchor.pop(key,None)
        self.strategy_anchor.pop(key,None)

    def clear(self):
        self.anchor.clear()
        self.strategy_anchor.clear()

    def delete(self,key):
        self.forget(key)
        self.report_highwater.pop(key,None)
        for prefix in ("eco","eco_strategy"):
            self.db.execute(f"DELETE FROM {prefix}_daily WHERE room=?",(key,))
            self.db.execute(f"DELETE FROM {prefix}_watermark WHERE room=?",(key,))

    def _watermark(self,prefix,key):
        result=self.db.execute(f"SELECT stamp FROM {prefix}_watermark WHERE room=?",(key,)).fetchone()
        return result[0] if result else None

    def _credit(self,prefix,key,start,now,zone):
        if self._watermark(prefix,key)!=start:
            return 0
        for day,seconds in split_days(start,now,zone):
            self.db.execute(f"""INSERT INTO {prefix}_daily VALUES(?,?,?)
                ON CONFLICT(room,day) DO UPDATE SET seconds=seconds+excluded.seconds""",
                (key,day,seconds))
        return now-start

    def _mark(self,prefix,key,now):
        self.db.execute(f"INSERT OR REPLACE INTO {prefix}_watermark VALUES(?,?)",(key,now))

    def observe(self,key,row,zone,binding=None):
        # The server calls under its lock and SQLite transaction only for
        # current successful samples. No interval bridges a restart.
        now=row["time"]
        report=row.get("temperature_reported")
        row.update(eco_strategy_counted_s=0,eco_strategy_running=False,
                   eco_counted_s=0,eco_verified=False)
        last_report=self.report_highwater.get(key)
        if (not finite(report) or not -10<=now-report<=1800
                or (last_report is not None and last_report[0]==binding and report<last_report[1])):
            # Timestamp regression is invalid for BOTH metrics. Keep the
            # highest valid report even after dropping both interval anchors.
            self.forget(key)
            return
        self.report_highwater[key]=(binding,report)
        old=self.strategy_anchor.pop(key,None)
        previous=self._watermark("eco_strategy",key)
        if (strategy_eligible(row) and (previous is None or now>=previous)):
            signature=(str(zone),binding,row["mode"],row["base"])
            if old and signature==old[1] and 0<now-old[0]<=MAX_GAP:
                row["eco_strategy_counted_s"]=self._credit("eco_strategy",key,old[0],now,zone)
            self._mark("eco_strategy",key,now)
            self.strategy_anchor[key]=(now,signature)
            row["eco_strategy_running"]=True

        old=self.anchor.pop(key,None)
        if not eligible(row) or not -10<=now-report<=REPORT_GAP:
            return
        signature=(str(zone),binding,row["mode"],row["target"],row["base"],row["setting"])
        previous=self._watermark("eco",key)
        if previous is not None and previous>now:
            return
        # A repeated state-machine timestamp is not a verification endpoint.
        # It can only maintain a bounded candidate while all intervening
        # successful controller samples agree. Credit only at a later report.
        compatible=(old and signature==old[1] and 0<now-old[3]<=MAX_GAP
                    and 0<now-old[0]<=REPORT_GAP and 0<=report-old[2]<=REPORT_GAP)
        if compatible and report==old[2]:
            self.anchor[key]=(old[0],signature,report,now)
            return
        ack=row.get("temperature_guard",{}).get("last") or {}
        verified=(row.get("proposal")==row["setting"] or (
            ack.get("phase")=="ha_observed_not_device_confirmed" and ack.get("expected")==row["setting"]
            and ack.get("eco_target")==row["target"] and ack.get("eco_base")==row["base"]))
        if not compatible and not verified:
            return
        if not -10<=now-report<=MAX_GAP:
            return
        if compatible:
            row["eco_counted_s"]=self._credit("eco",key,old[0],now,zone)
        self._mark("eco",key,now)
        self.anchor[key]=(now,signature,report,now)
        row["eco_verified"]=True

    def recent(self,key,today,*,strategy=False):
        prefix="eco_strategy" if strategy else "eco"
        first=(today-timedelta(days=6)).isoformat()
        return dict(self.db.execute(f"""SELECT day,seconds FROM {prefix}_daily
            WHERE room=? AND day BETWEEN ? AND ? ORDER BY day DESC""",
            (key,first,today.isoformat())))
