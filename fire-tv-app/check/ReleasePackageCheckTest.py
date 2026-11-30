#!/usr/bin/env python3
"""Exercise release gates that prevent a debug or wrong-identity APK being labelled production."""

import unittest

from ReleasePackageCheck import check_badging, check_signer, OLD_DEBUG_CERT

METADATA = {"schemaVersion": 1, "applicationId": "com.rookiequest.jambaloop.tv",
            "versionCode": 5, "versionName": "1.4", "minSdk": 22, "targetSdk": 34}
BADGING = """package: name='com.rookiequest.jambaloop.tv' versionCode='5' versionName='1.4' platformBuildVersionName='14'
sdkVersion:'22'
targetSdkVersion:'34'
uses-permission: name='android.permission.INTERNET'
uses-permission: name='android.permission.ACCESS_NETWORK_STATE'
launchable-activity: name='com.rookiequest.jambaloop.MainActivity'
"""
CERT = "a1" * 32
SIGNER = f"Signer #1 certificate DN: CN=Release\nSigner #1 certificate SHA-256 digest: {CERT}\n"


class ReleaseGates(unittest.TestCase):
    def test_pinned_release_and_unsigned_candidate_are_distinct(self):
        self.assertEqual(check_badging(BADGING, METADATA, "signed")["versionCode"], 5)
        self.assertEqual(check_signer(True, SIGNER, "signed", CERT.upper()), CERT)
        self.assertIsNone(check_signer(False, "", "unsigned", None))
        with self.assertRaises(ValueError):
            check_signer(True, SIGNER, "unsigned", None)

    def test_release_never_falls_back_to_missing_or_wrong_pin(self):
        for pin in (None, "", "not-a-certificate", "b2" * 32):
            with self.subTest(pin=pin), self.assertRaises(ValueError):
                check_signer(True, SIGNER, "signed", pin)
        with self.assertRaises(ValueError):
            check_signer(False, SIGNER, "signed", CERT)

    def test_even_pinned_debug_certificate_is_rejected(self):
        for signer, pin in ((SIGNER.replace("CN=Release", "CN=Android Debug"), CERT),
                            (SIGNER.replace(CERT, OLD_DEBUG_CERT), OLD_DEBUG_CERT)):
            with self.assertRaises(ValueError):
                check_signer(True, signer, "signed", pin)

    def test_multiple_signers_and_debuggable_release_are_rejected(self):
        with self.assertRaises(ValueError):
            check_signer(True, SIGNER + SIGNER.replace("#1", "#2"), "signed", CERT)
        with self.assertRaises(ValueError):
            check_badging(BADGING + "application-debuggable\n", METADATA, "signed")
        self.assertTrue(check_badging(BADGING + "application-debuggable\n", METADATA, "debug")["debuggable"])

    def test_wrong_package_version_sdk_or_permission_requires_review(self):
        for wrong in (BADGING.replace("com.rookiequest.jambaloop.tv", "com.example.other"),
                      BADGING.replace("versionCode='5'", "versionCode='2'"),
                      BADGING.replace("targetSdkVersion:'34'", "targetSdkVersion:'22'"),
                      BADGING + "uses-permission: name='android.permission.CAMERA'\n"):
            with self.subTest(wrong=wrong), self.assertRaises(ValueError):
                check_badging(wrong, METADATA, "signed")


if __name__ == "__main__":
    unittest.main()
