"""Per-room confirmed mode intervals. No integration across process boundaries."""
from datetime import datetime, time, timedelta
from math import isfinite

MAX_GAP=90


def split_days(start,end,zone):
    while start<end:
        day=datetime.fromtimestamp(start,zone).date()
        midnight=int(datetime.combine(day+timedelta(days=1),time.min,tzinfo=zone).timestamp())
        stop=min(end,midnight)
        if stop<=start:
            raise ValueError("invalid day boundary")
        yield day.isoformat(),stop-start
        start=stop


def eligible(row):
    return (not row.get("observe") and row.get("status")=="active" and row.get("regulating")
            and row.get("eco") and row.get("eco_effective") is True and row.get("base")!=row.get("target")
            and row.get("presence")=="off" and not row.get("protected")
            and row.get("mode") in ("heat","cool")
            and row.get("hvac_action","unsupported") in (
                "unsupported","idle","heating" if row["mode"]=="heat" else "cooling")
            and not row.get("delivery_issue")
            and not row.get("temperature_pending") and not row.get("frozen")
            and row.get("setting") is not None and row.get("temp") is not None
            and (not row.get("requires_rh",row.get("mode")=="cool") or row.get("rh") is not None))


class Ledger:
    def __init__(self,db):
        self.db=db
        self.anchor={}
        db.execute("""CREATE TABLE IF NOT EXISTS eco_daily(
            room TEXT NOT NULL, day TEXT NOT NULL, seconds INTEGER NOT NULL,
            PRIMARY KEY(room,day))""")
        db.execute("""CREATE TABLE IF NOT EXISTS eco_watermark(
            room TEXT PRIMARY KEY, stamp INTEGER NOT NULL)""")

    def forget(self,key):
        self.anchor.pop(key,None)

    def delete(self,key):
        self.forget(key)
        self.db.execute("DELETE FROM eco_daily WHERE room=?",(key,))
        self.db.execute("DELETE FROM eco_watermark WHERE room=?",(key,))

    def observe(self,key,row,zone):
        # Each sample is an endpoint, never a reason to assume the next minute.
        old=self.anchor.pop(key,None)
        now=row["time"]
        row.update(eco_counted_s=0,eco_verified=False)
        report=row.get("temperature_reported")
        if (not eligible(row) or type(report) not in (int,float) or not isfinite(report)
                or not -10<=now-report<=MAX_GAP):
            return
        # Do not integrate a repeated cache timestamp even if PI agrees.
        if old and report<=old[2]:
            return
        signature=(str(zone),row["mode"],row["target"],row["base"],row["setting"])
        compatible=old and old[1]==signature and 0<now-old[0]<=MAX_GAP and 0<report-old[2]<=MAX_GAP
        ack=row.get("temperature_guard",{}).get("last") or {}
        verified=(row.get("proposal")==row["setting"] or (
            ack.get("phase")=="ha_observed_not_device_confirmed" and ack.get("expected")==row["setting"]
            and ack.get("eco_target")==row["target"] and ack.get("eco_base")==row["base"]))
        if not compatible and not verified:
            return
        previous=self.db.execute("SELECT stamp FROM eco_watermark WHERE room=?",(key,)).fetchone()
        if previous and previous[0]>now:
            return
        if compatible and previous and previous[0]==old[0]:
            for day,seconds in split_days(old[0],now,zone):
                self.db.execute("""INSERT INTO eco_daily VALUES(?,?,?)
                    ON CONFLICT(room,day) DO UPDATE SET seconds=seconds+excluded.seconds""",
                    (key,day,seconds))
                row["eco_counted_s"]+=seconds
        self.db.execute("INSERT OR REPLACE INTO eco_watermark VALUES(?,?)",(key,now))
        self.anchor[key]=(now,signature,report)
        row["eco_verified"]=True

    def recent(self,key,today):
        first=(today-timedelta(days=6)).isoformat()
        return dict(self.db.execute("""SELECT day,seconds FROM eco_daily
            WHERE room=? AND day BETWEEN ? AND ? ORDER BY day DESC""",
            (key,first,today.isoformat())))
