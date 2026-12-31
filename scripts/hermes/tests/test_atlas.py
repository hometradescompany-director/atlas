import hashlib, json, os, pathlib, platform, subprocess, tempfile, unittest
ROOT=pathlib.Path(__file__).resolve().parents[1]
class TestAtlas(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.env={**os.environ,'XDG_STATE_HOME':self.tmp.name}
    def tearDown(self): self.tmp.cleanup()
    def cli(self,*args,input=None):
        return subprocess.run([str(ROOT/'atlas'),*args],cwd=ROOT,env=self.env,text=True,input=input,capture_output=True,timeout=20)
    def test_doctor(self):
        result=self.cli('doctor')
        self.assertEqual(result.returncode,0,result.stderr)
        x=json.loads(result.stdout)
        expected=platform.freedesktop_os_release()
        self.assertEqual(x['distribution']['ID'],expected['ID'])
        self.assertEqual(x['architecture'],platform.machine())
        self.assertEqual(x['authority'],'user-space; no automatic elevation')
        self.assertIn('python3', x['available_tools'])
    def test_lenses(self):
        cards=json.loads((ROOT/'artifacts/reference.json').read_text())
        for card in cards:
            for lens in ('quick','teach','systems','agent'):
                result=self.cli('learn',card['id'],'--lens',lens)
                self.assertEqual(result.returncode,0)
                self.assertIn(card[lens],result.stdout)
    def test_receipt(self):
        r=self.cli('run','python.version')
        self.assertEqual(r.returncode,0,r.stderr)
        receipts=pathlib.Path(self.tmp.name,'atlas-debian','witness.jsonl')
        entries=[json.loads(line) for line in receipts.read_text().splitlines()]
        self.assertEqual(len(entries),1)
        self.assertEqual(entries[0]['exit_code'],0)
        self.assertEqual(entries[0]['action'],'python.version')
        card=next(c for c in json.loads((ROOT/'artifacts/reference.json').read_text()) if c['id']=='python.version')
        self.assertEqual(entries[0]['artifact_hash'],hashlib.sha256(json.dumps(card,sort_keys=True).encode()).hexdigest())
        self.assertNotIn('stdout',entries[0])
        self.assertIn(entries[0]['id'],self.cli('witness').stdout)
    def test_unknown(self):
        r=self.cli('run','anything; echo not-executed')
        self.assertEqual(r.returncode,2)
        self.assertFalse(pathlib.Path(self.tmp.name,'atlas-debian').exists())
    def test_invalid_browser(self):
        for url in ('file:///etc/passwd','javascript:alert(1)','https://[invalid'):
            self.assertEqual(self.cli('browser',url,'--preview').returncode,2)
    def test_browser_preview(self):
        p=self.cli('browser','--preview')
        self.assertEqual(p.returncode,0)
        self.assertEqual(json.loads(p.stdout)['launch'],'not executed')
    def test_shell(self):
        r=self.cli('shell',input='learn python.version --lens quick\nexit\n')
        self.assertEqual(r.returncode,0)
        self.assertIn('python3 --version',r.stdout)
    def test_browser_cards(self):
        html=(ROOT/'browser.html').read_text()
        for card in json.loads((ROOT/'artifacts/reference.json').read_text()):
            self.assertIn(card['id'],html)
            for lens in ('quick','teach','systems','agent'): self.assertIn(card[lens],html)
if __name__=='__main__': unittest.main()
