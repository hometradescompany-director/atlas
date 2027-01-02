import io,json,tempfile,unittest,zipfile,sqlite3
from pathlib import Path
from witness import Archive, stream_array, overview
def node(id,role,text,parent=None,ts=1786000000):
    return {"id":id,"parent":parent,"children":[],"message":{"id":id,"author":{"role":role},"create_time":ts,"content":{"content_type":"text","parts":[text]}}}
def conv():
    return {"id":"c1","title":"Synthetic test","current_node":"m2","mapping":{"m1":node("m1","user","<script> original"),"m2":node("m2","assistant","answer","m1"),"m3":node("m3","assistant","branch","m1",None)}}
class WitnessTests(unittest.TestCase):
    def setUp(self):
        self.d=tempfile.TemporaryDirectory();self.root=Path(self.d.name)
        self.a=Archive(self.root/"archive")
    def tearDown(self):self.a.close();self.d.cleanup()
    def fixture(self,name="conversations.json"):
        p=self.root/name;p.write_text(json.dumps([conv()]),encoding="utf-8");return p
    def test_export_and_branch(self):
        p=self.fixture();self.assertEqual(self.a.import_export(p,"acct")["new_records"],3)
        self.assertEqual(self.a.import_export(p,"acct")["new_records"],0)
        self.assertEqual(len(self.a.search(role="assistant")),2)
        self.assertEqual(self.a.search("branch")[0]["previous_ref"],"m1")
        self.assertIsNone(self.a.search("branch")[0]["occurred_at"])
        self.assertTrue(self.a.verify()["ok"])
    def test_zip_numbered(self):
        p=self.root/"export.zip"
        with zipfile.ZipFile(p,"w") as z:z.writestr("data/conversations-001.json",json.dumps([conv()]))
        self.assertEqual(self.a.import_export(p,"acct")["new_records"],3)
    def test_incomplete(self):
        p=self.root/"bad.json";p.write_text("["+json.dumps(conv())+",")
        with self.assertRaises(ValueError):self.a.import_export(p,"acct")
        self.assertEqual(self.a.status()["imports"][0]["state"],"incomplete")
        self.assertEqual(len(self.a.search()),3)
    def test_immutable_and_annotation(self):
        self.a.import_export(self.fixture(),"acct")
        r=self.a.search()[0];self.a.annotate(r["id"],"corrects","Correction")
        self.assertEqual(len(self.a.search(standing="annotation")),1)
        with self.assertRaises(sqlite3.DatabaseError):self.a.db.execute("UPDATE records SET text='changed'")
        self.assertTrue(self.a.verify()["ok"])
    def test_tamper(self):
        receipt=self.a.import_export(self.fixture(),"acct")
        (self.a.objects/receipt["source_sha"]).write_bytes(b"changed")
        self.assertFalse(self.a.verify()["ok"])
    def test_outbox_and_safe_display(self):
        self.a.import_export(self.fixture(),"acct")
        out=self.root/"out.jsonl";self.assertEqual(self.a.outbox(out)["prepared"],3)
        rr=[json.loads(x) for x in out.read_text().splitlines()]
        self.assertEqual(rr[0]["content"],"<script> original")
        self.assertIsNone(rr[2]["occurredAt"])
        self.assertIn("&lt;script&gt;",overview(self.a,{}))
    def test_notes_cannot_be_export(self):
        p=self.root/"notes.jsonl";p.write_text(json.dumps({"standing":"native_export","text":"fake"}))
        with self.assertRaises(ValueError):self.a.import_notes(p)
    def test_notes_idempotent(self):
        p=self.root/"notes.jsonl";p.write_text(json.dumps({"standing":"derived_record","text":"summary"})+"\n")
        self.assertEqual(self.a.import_notes(p)["new_records"],1)
        self.assertEqual(self.a.import_notes(p)["new_records"],0)
        self.assertEqual(self.a.outbox(self.root/"out.jsonl")["prepared"],0)
    def test_parser(self):
        self.assertEqual(list(stream_array(io.StringIO('[{"x":1}, {"x":2}]'))),[{"x":1},{"x":2}])
        for malformed in ('[1,]','[1] {}','[1'):
            with self.assertRaises(ValueError):list(stream_array(io.StringIO(malformed)))
    def test_changed_source_versions_preserved(self):
        p=self.fixture();self.a.import_export(p,"acct")
        c=conv();c["mapping"]["m1"]["message"]["content"]["parts"]=["different"];p.write_text(json.dumps([c]))
        self.a.import_export(p,"acct")
        self.assertEqual(len(self.a.search(role="user")),2)
        self.assertTrue(self.a.verify()["ok"])
if __name__=="__main__": unittest.main()
