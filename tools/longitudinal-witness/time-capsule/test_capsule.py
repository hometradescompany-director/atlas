import tempfile
from pathlib import Path
import shutil
import unittest
from capsule import pack, reconstruct, BLOCK

class CapsuleTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.source = self.root / "source"
        self.payload = (b"Atlas continuity\n" * 300000) + b"end"
        self.source.write_bytes(self.payload)
        self.capsule = self.root / "capsule"
        self.receipt = pack(self.source, self.capsule, "synthetic fixture")
    def tearDown(self):
        self.tmp.cleanup()
    def test_intact(self):
        self.assertEqual(reconstruct(self.capsule)["verification"], "byte_exact")
    def test_missing_whole_volume(self):
        shutil.rmtree(self.capsule / "volume-0")
        output = self.root / "recovered"
        receipt = reconstruct(self.capsule, output, self.receipt["manifest_sha256"])
        self.assertEqual(output.read_bytes(), self.payload)
        self.assertEqual(len(receipt["defects"]), self.receipt["stripes"])
    def test_corrupt_shard(self):
        (self.capsule / "volume-2" / "stripe-00000000.bin").write_bytes(b"bad")
        self.assertEqual(reconstruct(self.capsule)["defects"][0]["absence"], "CORRUPTED")
    def test_two_losses_refused(self):
        for v in (0, 1):
            (self.capsule / f"volume-{v}" / "stripe-00000000.bin").unlink()
        output = self.root / "recovered"
        with self.assertRaises(ValueError):
            reconstruct(self.capsule, output)
        self.assertFalse(output.exists())
    def test_no_overwrite(self):
        with self.assertRaises(FileExistsError):
            reconstruct(self.capsule, self.source)
        self.assertEqual(self.source.read_bytes(), self.payload)
    def test_wrong_manifest_anchor(self):
        with self.assertRaises(ValueError):
            reconstruct(self.capsule, expected="0"*64)
    def test_empty(self):
        source = self.root / "empty"
        source.touch()
        capsule = self.root / "empty-capsule"
        pack(source, capsule)
        output = self.root / "empty-restored"
        reconstruct(capsule, output)
        self.assertEqual(output.read_bytes(), b"")
    def test_conflicting_manifest(self):
        path = self.capsule / "volume-3" / "manifest.json"
        path.write_bytes(path.read_bytes().replace(b"synthetic fixture", b"different fixture"))
        with self.assertRaises(ValueError):
            reconstruct(self.capsule)
        self.assertEqual(reconstruct(self.capsule, expected=self.receipt["manifest_sha256"])["verification"], "byte_exact")

if __name__ == "__main__":
    unittest.main()
