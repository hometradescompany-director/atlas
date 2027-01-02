import hashlib,json,os,pathlib,subprocess,tempfile,unittest
ROOT=pathlib.Path(__file__).resolve().parents[1]
CARDS={c['id']:c for c in json.loads((ROOT/'artifacts/reference.json').read_text()) if c.get('provider')}
def digest(c):return hashlib.sha256(json.dumps(c,sort_keys=True).encode()).hexdigest()
class HermesTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.env={**os.environ,'XDG_STATE_HOME':self.tmp.name}
    def tearDown(self):self.tmp.cleanup()
    def cli(self,*args):
        return subprocess.run([str(ROOT/'atlas'),*args],cwd=ROOT,env=self.env,text=True,capture_output=True,timeout=20)
    def data(self,*args):
        r=self.cli(*args);self.assertEqual(r.returncode,0,r.stderr);return json.loads(r.stdout)
    def test_map(self):
        d=self.data('hermes','map')
        self.assertEqual(set(d['providers']),{'cloudflare','gcp','azure','aws'})
        self.assertEqual(sum(len(p['artifacts']) for p in d['providers'].values()),30)
        self.assertEqual(list(self.data('hermes','map','azure')['providers']),['azure'])
    def test_projections(self):
        foundry=self.data('hermes','foundry')['references']
        education=[l for m in self.data('hermes','education')['modules'] for l in m['lessons']]
        expected={i:digest(c) for i,c in CARDS.items()}
        for view in (foundry,education):
            self.assertEqual({r['artifact_id']:r['sha256'] for r in view},expected)
    def test_plan_receipts(self):
        for ident,c in CARDS.items():
            p=self.data('hermes','plan',ident)
            self.assertEqual(p['status'],'not executed')
            self.assertEqual(p['argv'],c['argv'])
        receipts=[json.loads(l) for l in (pathlib.Path(self.tmp.name)/'atlas-debian/witness.jsonl').read_text().splitlines()]
        self.assertEqual(len(receipts),30)
        for r in receipts:
            self.assertEqual(r['remote_calls'],0)
            self.assertEqual(r['artifact_hash'],digest(CARDS[r['action']]))
            self.assertEqual(r['outcome'],'plan-only')
            self.assertNotIn('stdout',r)
    def test_no_cloud_execution_even_with_tool(self):
        bin=pathlib.Path(self.tmp.name,'bin');bin.mkdir()
        marker=pathlib.Path(self.tmp.name,'execution')
        for c in CARDS.values():
            fake=bin/c['tool'];fake.write_text('#!/bin/sh\n: > "'+str(marker)+'"\n');fake.chmod(0o700)
        self.env['PATH']=str(bin)+os.pathsep+self.env['PATH']
        for ident in CARDS:
            self.assertEqual(self.cli('run',ident).returncode,2)
        self.assertFalse(marker.exists())
        self.assertTrue(self.data('hermes','plan','hermes.aws.caller')['tool_available'])
        self.assertFalse(marker.exists())
    def test_commission(self):
        d=self.data('hermes','commission')
        self.assertEqual(d['artifact_count'],30)
        self.assertEqual(d['remote_calls'],0)
        self.assertTrue(d['content_hash'].startswith('sha256:'))
    def test_study(self):
        d=self.data('hermes','study','hermes.aws.vpcs')
        self.assertIn('Use --reveal',d['self_check'])
        d=self.data('hermes','study','hermes.aws.vpcs','--reveal')
        self.assertEqual(d['self_check'],CARDS['hermes.aws.vpcs']['systems'])
        self.assertIn('hermes.azure.vnets',d['related'])
    def test_termux(self):
        self.assertEqual(self.data('hermes','termux')['status'],'unavailable')
    def test_domains(self):
        for p in ('cloudflare','gcp','azure','aws'):
            self.assertTrue({'dns','networking','databases','serverless'} <= {c['capability'] for c in CARDS.values() if c['provider']==p})
    def test_unknown_plan(self):
        self.assertEqual(self.cli('hermes','plan','files.list').returncode,2)
    def test_ancestry(self):
        for c in CARDS.values():
            self.assertTrue(c['source'].startswith('https://'))
            self.assertEqual(c['source'],c['upstream']['reference'])
            self.assertEqual(c['execution'],'plan-only')
            self.assertTrue(c['scope'])
if __name__=='__main__':unittest.main()
