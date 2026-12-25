#!/usr/bin/env python3
"""Offline longitudinal Witness custody adapter. Python 3.10+, stdlib only."""
import argparse
import contextlib
import datetime as dt
import hashlib
import html
import io
import json
import os
import re
import shutil
import sqlite3
import sys
import tempfile
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path, PurePosixPath
from urllib.parse import urlsplit, parse_qs

VERSION = "0.1.0"
ROLES = ("user", "assistant", "system", "tool")
STANDING = ("native_export", "observed_excerpt", "derived_record", "gap", "annotation")
OPAQUE = re.compile(r"^[A-Za-z0-9._:-]{1,256}$")
ZERO = "0" * 64
def canonical(x):
    return json.dumps(x, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False)
def digest(b):
    return hashlib.sha256(b).hexdigest()
def now():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")
def timestamp(x):
    if x is None: return None
    try:
        if isinstance(x, (int, float)) and not isinstance(x, bool):
            d = dt.datetime.fromtimestamp(x, dt.timezone.utc)
        elif isinstance(x, str):
            d = dt.datetime.fromisoformat(x.replace("Z","+00:00"))
            if d.tzinfo is None: return None
        else: return None
        return d.astimezone(dt.timezone.utc).isoformat(timespec="milliseconds").replace("+00:00","Z")
    except (ValueError, OverflowError, OSError): return None
def opaque(x):
    return isinstance(x, str) and bool(OPAQUE.fullmatch(x))
def sha_file(path):
    h = hashlib.sha256()
    with open(path,"rb") as f:
        for b in iter(lambda: f.read(1024*1024), b""): h.update(b)
    return h.hexdigest()
def stream_array(f):
    """Stream top-level JSON array, bounded by one conversation + buffer."""
    dec=json.JSONDecoder(); buf=""; pos=0; eof=False
    def fill():
        nonlocal buf,pos,eof
        buf=buf[pos:]; pos=0
        b=f.read(1024*1024)
        if not b: eof=True
        buf+=b
    def ws():
        nonlocal pos
        while True:
            while pos<len(buf) and buf[pos].isspace(): pos+=1
            if pos<len(buf) or eof: return
            fill()
    ws()
    if pos>=len(buf) or buf[pos]!="[": raise ValueError("Expected top-level conversation array")
    pos+=1; first=True
    while True:
        ws()
        if pos<len(buf) and buf[pos]=="]":
            pos+=1; ws()
            if pos!=len(buf) or not eof: raise ValueError("Unexpected trailing JSON")
            return
        if not first:
            if pos>=len(buf) or buf[pos]!=",": raise ValueError("Expected array separator")
            pos+=1; ws()
            if pos<len(buf) and buf[pos]=="]": raise ValueError("Trailing comma")
        while True:
            try: value,end=dec.raw_decode(buf,pos); pos=end; break
            except json.JSONDecodeError:
                if eof: raise
                fill()
        yield value
        first=False

SCHEMA = """
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS sources(
  sha TEXT PRIMARY KEY, basename TEXT NOT NULL, byte_count INTEGER NOT NULL,
  kind TEXT NOT NULL, received_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS imports(
  source_sha TEXT NOT NULL REFERENCES sources(sha), account_ref TEXT NOT NULL,
  state TEXT NOT NULL, detail TEXT NOT NULL, PRIMARY KEY(source_sha,account_ref));
CREATE TABLE IF NOT EXISTS records(
  seq INTEGER PRIMARY KEY, id TEXT UNIQUE NOT NULL, source_sha TEXT REFERENCES sources(sha),
  locator TEXT NOT NULL, standing TEXT NOT NULL, account_ref TEXT, conversation_ref TEXT,
  title TEXT, message_ref TEXT, previous_ref TEXT, role TEXT, occurred_at TEXT,
  observed_at TEXT NOT NULL, text TEXT NOT NULL, payload TEXT NOT NULL,
  prev_hash TEXT NOT NULL, record_hash TEXT UNIQUE NOT NULL);
CREATE INDEX IF NOT EXISTS records_date ON records(occurred_at,seq);
CREATE INDEX IF NOT EXISTS records_identity ON records(account_ref,conversation_ref,message_ref);
CREATE INDEX IF NOT EXISTS records_role ON records(role,standing);
CREATE TRIGGER IF NOT EXISTS records_no_update BEFORE UPDATE ON records BEGIN SELECT RAISE(ABORT,'immutable record'); END;
CREATE TRIGGER IF NOT EXISTS records_no_delete BEFORE DELETE ON records BEGIN SELECT RAISE(ABORT,'immutable record'); END;
CREATE TRIGGER IF NOT EXISTS sources_no_update BEFORE UPDATE ON sources BEGIN SELECT RAISE(ABORT,'immutable source'); END;
CREATE TRIGGER IF NOT EXISTS sources_no_delete BEFORE DELETE ON sources BEGIN SELECT RAISE(ABORT,'immutable source'); END;
"""
FIELDS=("id","source_sha","locator","standing","account_ref","conversation_ref","title","message_ref","previous_ref","role","occurred_at","observed_at","text","payload")
class Archive:
    def __init__(self, path):
        self.path=Path(path).resolve()
        self.path.mkdir(mode=0o700,parents=True,exist_ok=True)
        self.objects=self.path/"objects"; self.objects.mkdir(mode=0o700,exist_ok=True)
        self.db=sqlite3.connect(self.path/"witness.sqlite3", timeout=30)
        self.db.row_factory=sqlite3.Row
        self.db.executescript(SCHEMA)
    def close(self): self.db.close()
    def preserve(self, path, kind):
        path=Path(path); h=hashlib.sha256()
        fd,tmp=tempfile.mkstemp(dir=self.objects)
        try:
            with os.fdopen(fd,"wb") as o, path.open("rb") as i:
                for b in iter(lambda:i.read(1024*1024), b""):
                    h.update(b); o.write(b)
                o.flush(); os.fsync(o.fileno())
            sha=h.hexdigest(); dst=self.objects/sha
            if dst.exists():
                if sha_file(dst)!=sha: raise ValueError("Existing object has incorrect hash")
                os.unlink(tmp)
            else: os.replace(tmp,dst)
            with self.db:
                self.db.execute("INSERT OR IGNORE INTO sources VALUES(?,?,?,?,?)",
                    (sha,path.name,dst.stat().st_size,kind,now()))
            return sha,dst
        finally:
            if os.path.exists(tmp): os.unlink(tmp)
    def add(self, **r):
        if r["standing"] not in STANDING: raise ValueError("Invalid record standing")
        r.setdefault("observed_at",now())
        r["payload"]=canonical(r.get("payload",{}))
        for f in FIELDS: r.setdefault(f,None)
        if not isinstance(r["text"],str): raise ValueError("Record text must be a string")
        # Dedup includes source snapshot and location; conflicting versions are retained.
        r["id"]=digest(canonical({k:r[k] for k in FIELDS if k not in ("id","observed_at")}).encode())
        if self.db.execute("SELECT 1 FROM records WHERE id=?",(r["id"],)).fetchone(): return False
        last=self.db.execute("SELECT seq,record_hash FROM records ORDER BY seq DESC LIMIT 1").fetchone()
        seq=last["seq"]+1 if last else 1; prev=last["record_hash"] if last else ZERO
        head=digest(canonical({"seq":seq,"prev_hash":prev,**{k:r[k] for k in FIELDS}}).encode())
        names=("seq",)+FIELDS+("prev_hash","record_hash")
        self.db.execute(f"INSERT INTO records ({','.join(names)}) VALUES ({','.join('?' for _ in names)})",
                        (seq,*(r[k] for k in FIELDS),prev,head))
        return True
    def _conversation(self,obj,sha,member,index,account):
        if not isinstance(obj,dict) or not isinstance(obj.get("mapping"),dict):
            raise ValueError(f"{member}[{index}]: missing conversation mapping")
        conversation=obj.get("conversation_id") or obj.get("id")
        if not opaque(conversation): conversation="local:"+digest(canonical(obj).encode())
        title=obj.get("title") if isinstance(obj.get("title"),str) else ""
        mapping=obj["mapping"]; n=0
        # All nodes, not just current branch. Preserve mapping nodes verbatim semantically.
        for node_id,node in mapping.items():
            if not isinstance(node,dict): raise ValueError("Unexpected conversation node")
            m=node.get("message")
            if not isinstance(m,dict): continue
            mid=m.get("id")
            if not opaque(mid): mid="local:"+digest(canonical([conversation,node_id]).encode())
            role=(m.get("author") or {}).get("role") if isinstance(m.get("author"),dict) else None
            content=m.get("content")
            parts=content.get("parts") if isinstance(content,dict) else None
            # Display projection only. Mixed/multimodal messages still retain full raw JSON.
            text="\n".join(p for p in parts if isinstance(p,str)) if isinstance(parts,list) else ""
            parent=mapping.get(node.get("parent"))
            pm=parent.get("message") if isinstance(parent,dict) else None
            prev=pm.get("id") if isinstance(pm,dict) else None
            if not opaque(prev): prev=None
            n+=self.add(source_sha=sha,locator=f"{member}[{index}].mapping[{node_id}]",
               standing="native_export",account_ref=account,conversation_ref=conversation,title=title,
               message_ref=mid,previous_ref=prev,role=role if isinstance(role,str) else None,
               occurred_at=timestamp(m.get("create_time")),text=text,
               payload={"node":node,"node_id":node_id,"conversation_source_id":obj.get("conversation_id") or obj.get("id"),
                        "current_node":obj.get("current_node"),"native_message_ref":opaque(m.get("id")),
                        "native_conversation_ref":opaque(obj.get("conversation_id") or obj.get("id"))})
        return n
    def import_export(self,path,account):
        if not opaque(account) or "@" in account: raise ValueError("Use an opaque account alias")
        sha,src=self.preserve(path,"chatgpt_export")
        old=self.db.execute("SELECT state FROM imports WHERE source_sha=? AND account_ref=?",(sha,account)).fetchone()
        if old and old["state"]=="complete": return {"new_records":0,"source_sha":sha,"status":"already imported"}
        with self.db:
            self.db.execute("INSERT OR REPLACE INTO imports VALUES(?,?,?,?)",(sha,account,"incomplete","Started; rerun to resume"))
        count=0
        def consume(f,member):
            nonlocal count
            for i,obj in enumerate(stream_array(f)):
                with self.db: count+=self._conversation(obj,sha,member,i,account)
        try:
            if zipfile.is_zipfile(src):
                with zipfile.ZipFile(src) as z:
                    members=[v for v in z.infolist() if not v.is_dir() and re.fullmatch(r"conversations(?:[-_]\d+)?\.json",PurePosixPath(v.filename).name)]
                    if not members: raise ValueError("No conversations.json or numbered conversation files found")
                    if len({v.filename for v in members})!=len(members): raise ValueError("Ambiguous duplicate ZIP entries")
                    for v in members:
                        with z.open(v) as raw, io.TextIOWrapper(raw,encoding="utf-8-sig") as f: consume(f,v.filename)
            else:
                with open(src,encoding="utf-8-sig") as f: consume(f,Path(path).name)
            with self.db: self.db.execute("UPDATE imports SET state='complete',detail=? WHERE source_sha=? AND account_ref=?",
                ("All recognized conversation arrays parsed; account-wide completeness unknown",sha,account))
        except Exception as e:
            with self.db: self.db.execute("UPDATE imports SET state='incomplete',detail=? WHERE source_sha=? AND account_ref=?",
                (f"{type(e).__name__}: import interrupted; prior committed conversations preserved",sha,account))
            raise
        return {"new_records":count,"source_sha":sha,"status":"complete for supplied source; full history unknown"}
    def import_notes(self,path):
        sha,src=self.preserve(path,"curated_records")
        count=0
        with self.db, open(src,encoding="utf-8") as f:
            for i,line in enumerate(f,1):
                if not line.strip(): continue
                x=json.loads(line)
                if x.get("standing") not in ("observed_excerpt","derived_record","gap","annotation"):
                    raise ValueError("Curated records cannot claim native export standing")
                count+=self.add(source_sha=sha,locator=f"line:{i}",standing=x["standing"],
                    account_ref=x.get("account_ref"),conversation_ref=x.get("conversation_ref"),
                    title=x.get("title"),message_ref=x.get("message_ref"),previous_ref=x.get("previous_ref"),
                    role=x.get("role"),occurred_at=timestamp(x.get("occurred_at")),text=x["text"],payload=x)
        return {"new_records":count,"source_sha":sha}
    def annotate(self,target,kind,text,link=None):
        with self.db:
            if target and not self.db.execute("SELECT 1 FROM records WHERE id=?",(target,)).fetchone(): raise ValueError("Unknown exact target ID")
            return self.add(source_sha=None,locator="local annotation",standing="gap" if kind=="gap" else "annotation",
                title=kind,text=text,payload={"target":target,"relation":kind,"link":link})
    def search(self,q="",role=None,standing=None,start=None,end=None,limit=100,offset=0):
        where=[]; vals=[]
        for col,v in (("role",role),("standing",standing)):
            if v: where.append(f"{col}=?"); vals.append(v)
        if q: where.append("(instr(lower(text),lower(?))>0 OR instr(lower(coalesce(title,'')),lower(?))>0)");vals.extend([q,q])
        if start: where.append("occurred_at>=?"); vals.append(start)
        if end: where.append("occurred_at<?"); vals.append(end)
        sql="SELECT * FROM records"+(" WHERE "+" AND ".join(where) if where else "")
        sql+=" ORDER BY occurred_at IS NULL,occurred_at,seq LIMIT ? OFFSET ?"
        return [dict(r) for r in self.db.execute(sql,(*vals,min(max(limit,1),500),max(offset,0)))]
    def status(self):
        return {"version":VERSION,"coverage":"Only supplied records; omissions and account-wide completeness unknown",
          "counts":dict(self.db.execute("SELECT standing,count(*) FROM records GROUP BY standing").fetchall()),
          "date_range":dict(self.db.execute("SELECT min(occurred_at) first,max(occurred_at) last,sum(occurred_at IS NULL) unknown_dates FROM records").fetchone()),
          "sources":[dict(r) for r in self.db.execute("SELECT * FROM sources ORDER BY received_at")],
          "imports":[dict(r) for r in self.db.execute("SELECT * FROM imports")]}
    def verify(self):
        errors=[]; prev=ZERO; seq=0
        for s in self.db.execute("SELECT * FROM sources"):
            p=self.objects/s["sha"]
            if not p.is_file() or p.stat().st_size!=s["byte_count"] or sha_file(p)!=s["sha"]: errors.append("source:"+s["sha"])
        for r in self.db.execute("SELECT * FROM records ORDER BY seq"):
            seq+=1
            value={"seq":r["seq"],"prev_hash":prev,**{k:r[k] for k in FIELDS}}
            if r["seq"]!=seq or r["prev_hash"]!=prev or digest(canonical(value).encode())!=r["record_hash"]:
                errors.append("record:"+r["id"])
            prev=r["record_hash"]
        return {"ok":not errors,"records":seq,"head":prev,"errors":errors,
                "qualification":"Integrity of this local archive only, not independent truth or completeness"}
    def outbox(self,path):
        """Prepare only exact single text-part native messages. No network transmission."""
        emitted=0; skipped=0; keys=set()
        with open(path,"x",encoding="utf-8") as f:
            for r in self.db.execute("SELECT * FROM records WHERE standing='native_export' ORDER BY seq"):
                p=json.loads(r["payload"]); m=p["node"]["message"]; c=m.get("content") or {}
                parts=c.get("parts") if isinstance(c,dict) else None
                if not (p["native_message_ref"] and p["native_conversation_ref"] and r["role"] in ROLES
                  and c.get("content_type")=="text" and isinstance(parts,list) and len(parts)==1
                  and isinstance(parts[0],str) and 0<len(parts[0].encode())<=5*1024*1024):
                    skipped+=1; continue
                key=(r["account_ref"],r["conversation_ref"],r["message_ref"],digest(parts[0].encode()))
                if key in keys: continue
                keys.add(key)
                doc={"source":{"provider":"chatgpt","accountRef":r["account_ref"],"conversationRef":r["conversation_ref"],
                  "messageRef":r["message_ref"],"previousMessageRef":r["previous_ref"],"identityStanding":"source_native"},
                  "role":r["role"],"content":parts[0],"occurredAt":r["occurred_at"],"observedAt":r["observed_at"]}
                f.write(canonical(doc)+"\n"); emitted+=1
        return {"prepared":emitted,"skipped_nonexact_or_unsupported":skipped,"transmitted":0,"contract":"AtlasChatTurnCapture/v0"}

STYLE="""*{box-sizing:border-box}body{margin:0;background:#f5f4f0;color:#202522;font:15px/1.5 system-ui,sans-serif}main{max-width:1120px;margin:auto;padding:34px 22px}header{border-bottom:1px solid #d8dcd5;margin-bottom:22px;padding-bottom:20px}h1{font-size:32px;margin:0;letter-spacing:-1px}h2{font-size:20px}small,.muted{color:#5b665f}.label{font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#43594d;font-weight:700}.stats{display:flex;flex-wrap:wrap;gap:12px}.stat{background:#fff;border:1px solid #dce0da;border-radius:8px;padding:12px 20px;min-width:130px}.stat b{display:block;font-size:26px}form{display:flex;flex-wrap:wrap;align-items:end;gap:10px;background:#fff;padding:15px;border:1px solid #dce0da;border-radius:8px}label{display:grid;gap:4px;font-size:12px;font-weight:600}input,select,button{font:inherit;padding:8px;border:1px solid #bcc7bf;border-radius:5px}button{background:#254f3f;color:white;cursor:pointer}a{color:#235740}article{background:#fff;border:1px solid #dce0da;border-radius:8px;padding:16px 20px;margin:12px 0}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}code{overflow-wrap:anywhere}.pill{color:#405f4d;background:#e5ece5;border-radius:20px;padding:3px 9px;font-size:12px}.nav{display:flex;gap:18px;align-items:center}summary{cursor:pointer}footer{margin-top:30px;color:#5b665f}"""
def esc(x): return html.escape(str(x if x is not None else "Unknown"),quote=True)
def shell(body):
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Atlas | Longitudinal Witness</title><style>'+STYLE+'</style></head><body><main><header><div class="label">Atlas · Private custody</div><h1>Longitudinal Witness</h1><div class="muted">Originals, observations and interpretations remain distinct.</div></header>'+body+'</main></body></html>'
def overview(a,params):
    st=a.status(); q=params.get("q",[""])[0]; role=params.get("role",[""])[0]; standing=params.get("standing",[""])[0]
    start=params.get("start",[""])[0]; end=params.get("end",[""])[0]
    try: offset=max(0,int(params.get("offset",["0"])[0]))
    except ValueError: offset=0
    rows=a.search(q,role,standing,start or None,end or None,limit=50,offset=offset)
    stats=''.join('<div class="stat"><b>'+str(st["counts"].get(k,0))+'</b>'+esc(label)+'</div>' for k,label in [("native_export","Native messages"),("observed_excerpt","Quoted excerpts"),("derived_record","Derived evidence"),("gap","Recorded gaps"),("annotation","Annotations")])
    opts=lambda values,selected: '<option value="">All</option>'+''.join('<option '+('selected ' if selected==x else '')+'value="'+esc(x)+'">'+esc(x.replace("_"," "))+'</option>' for x in values)
    body='<div class="stats">'+stats+'</div><p class="muted">Coverage: '+esc(st["coverage"])+' · '+esc(st["date_range"]["unknown_dates"] or 0)+' records lack an asserted date.</p>'
    body+='<form method="get"><label>Search original text or title<input name="q" value="'+esc(q)+'"></label><label>Role<select name="role">'+opts(ROLES,role)+'</select></label><label>Standing<select name="standing">'+opts(STANDING,standing)+'</select></label><label>From (UTC)<input type="date" name="start" value="'+esc(start)+'"></label><label>Before (UTC)<input type="date" name="end" value="'+esc(end)+'"></label><button>Search</button></form>'
    body+='<h2>Timeline</h2>'
    if not rows: body+='<article>No matching records. This does not establish that the events never occurred.</article>'
    for r in rows:
        t=r["text"]
        body+='<article><div><span class="pill">'+esc(r["standing"].replace("_"," "))+'</span> <span class="muted">'+esc(r["role"] or "Evidence")+' · '+esc(r["occurred_at"])+'</span></div><h3><a href="/record?id='+esc(r["id"])+'">'+esc(r["title"] or "Untitled record")+'</a></h3><pre>'+esc(t[:1000])+('…' if len(t)>1000 else '')+'</pre><small>Receipt '+esc(r["id"][:16])+' · '+esc(r["locator"])+'</small></article>'
    from urllib.parse import urlencode
    p={k:v[0] for k,v in params.items() if v}
    body+='<div class="nav">'
    if offset: body+='<a href="/?'+esc(urlencode({**p,"offset":max(0,offset-50)}))+'">Previous</a>'
    if len(rows)==50: body+='<a href="/?'+esc(urlencode({**p,"offset":offset+50}))+'">Next</a>'
    body+='</div><h2>Source custody</h2>'
    for s in st["sources"]:
        body+='<article><b>'+esc(s["basename"])+'</b><p>'+esc(s["kind"])+' · '+str(s["byte_count"])+' bytes</p><code>'+esc(s["sha"])+'</code></article>'
    for i in st["imports"]:
        body+='<p>'+esc(i["state"])+' — '+esc(i["detail"])+'</p>'
    return shell(body+'<footer>Local read-only viewer. Use the CLI to import, annotate, verify or prepare an Atlas outbox.</footer>')
def detail(a,rid):
    row=a.db.execute("SELECT * FROM records WHERE id=?",(rid,)).fetchone()
    if not row: return shell("<p>Unknown record.</p>"),404
    r=dict(row)
    body='<p><a href="/">← Timeline</a></p><article><span class="pill">'+esc(r["standing"])+'</span><h2>'+esc(r["title"] or "Untitled record")+'</h2><pre>'+esc(r["text"])+'</pre></article><article><h2>Receipt</h2>'
    for k in ("id","seq","role","occurred_at","observed_at","account_ref","conversation_ref","message_ref","previous_ref","source_sha","locator","prev_hash","record_hash"):
        body+='<div><b>'+esc(k)+'</b> <code>'+esc(r[k])+'</code></div>'
    body+='<details><summary>Preserved record payload</summary><pre>'+esc(json.dumps(json.loads(r["payload"]),ensure_ascii=False,indent=2))+'</pre></details></article>'
    return shell(body),200
def serve(path,port):
    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            if self.headers.get("Host") not in (f"127.0.0.1:{port}",f"localhost:{port}"):
                self.send_error(403); return
            u=urlsplit(self.path); params=parse_qs(u.query)
            a=Archive(path)
            try:
                if u.path=="/": result,code=overview(a,params),200
                elif u.path=="/record": result,code=detail(a,params.get("id",[""])[0])
                else: result,code=shell("<p>Not found.</p>"),404
            finally:a.close()
            b=result.encode(); self.send_response(code)
            self.send_header("Content-Type","text/html; charset=utf-8")
            self.send_header("Content-Length",str(len(b)))
            self.send_header("Cache-Control","no-store")
            self.send_header("Content-Security-Policy","default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'")
            self.send_header("X-Content-Type-Options","nosniff"); self.send_header("Referrer-Policy","no-referrer")
            self.end_headers();self.wfile.write(b)
        def log_message(self,*args): pass # Keep search text out of HTTP logs.
    server=ThreadingHTTPServer(("127.0.0.1",port),Handler)
    print(f"Private read-only archive: http://127.0.0.1:{port} (Ctrl+C to stop)",flush=True)
    try: server.serve_forever()
    except KeyboardInterrupt: pass
    finally: server.server_close()
def main():
    os.umask(0o077)
    p=argparse.ArgumentParser(description=__doc__); p.add_argument("--archive",default=str(Path.home()/".atlas-witness"))
    s=p.add_subparsers(dest="cmd",required=True)
    s.add_parser("init")
    i=s.add_parser("import-export"); i.add_argument("file");i.add_argument("--account",required=True)
    i=s.add_parser("import-notes");i.add_argument("file")
    s.add_parser("status");s.add_parser("verify")
    i=s.add_parser("search");i.add_argument("query",nargs="?",default="");i.add_argument("--role",choices=ROLES);i.add_argument("--standing",choices=STANDING);i.add_argument("--from",dest="start");i.add_argument("--before",dest="end");i.add_argument("--limit",type=int,default=100);i.add_argument("--offset",type=int,default=0)
    i=s.add_parser("show");i.add_argument("id")
    i=s.add_parser("annotate");i.add_argument("kind",choices=["supports","contradicts","corrects","relates","evidence","gap","observation"]);i.add_argument("text");i.add_argument("--target");i.add_argument("--link")
    i=s.add_parser("outbox");i.add_argument("file")
    i=s.add_parser("serve");i.add_argument("--port",type=int,default=8765)
    args=p.parse_args()
    if args.cmd=="serve": serve(args.archive,args.port);return
    a=Archive(args.archive)
    try:
        if args.cmd in ("init","status"): r=a.status()
        elif args.cmd=="verify": r=a.verify()
        elif args.cmd=="import-export": r=a.import_export(args.file,args.account)
        elif args.cmd=="import-notes": r=a.import_notes(args.file)
        elif args.cmd=="search": r=a.search(args.query,args.role,args.standing,args.start,args.end,args.limit,args.offset)
        elif args.cmd=="show":
            row=a.db.execute("SELECT * FROM records WHERE id=?",(args.id,)).fetchone()
            if not row: raise ValueError("Unknown exact record ID")
            r=dict(row)
        elif args.cmd=="annotate":r={"added":a.annotate(args.target,args.kind,args.text,args.link)}
        elif args.cmd=="outbox":r=a.outbox(args.file)
        print(json.dumps(r,ensure_ascii=False,indent=2))
        if args.cmd=="verify" and not r["ok"]: return 1
    finally:a.close()
if __name__=="__main__":
    try:sys.exit(main())
    except (ValueError,OSError,sqlite3.Error,zipfile.BadZipFile) as e:
        print(f"Error: {type(e).__name__}: {e}",file=sys.stderr);sys.exit(1)
