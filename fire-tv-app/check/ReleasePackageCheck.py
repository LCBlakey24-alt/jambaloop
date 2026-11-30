#!/usr/bin/env python3
"""Verify an APK before labelling it debug, unsigned, or a signed release candidate.

Uses Android SDK tools and writes only public artifact/provenance information.
It does not sign an APK, create keys, or contact the Appstore.
"""

import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import zipfile

APPLICATION_ID = "com.rookiequest.jambaloop.tv"
OLD_DEBUG_CERT = "8be495cfc8dad72680ceeb4448f189c08938c73034353aba4b33d3d20ca2348a"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def fingerprint(value):
    clean = value.replace(":", "").strip().lower()
    require(re.fullmatch(r"[0-9a-f]{64}", clean) is not None,
            "The expected release certificate must be a SHA-256 fingerprint (64 hex digits).")
    return clean


def check_badging(badging, metadata, kind):
    require(metadata.get("schemaVersion") == 1, "Unsupported build metadata schema.")
    require(metadata.get("applicationId") == APPLICATION_ID, "Build metadata changes the established package identity.")
    package = re.search(r"^package: name='([^']+)' versionCode='(\d+)' versionName='([^']*)'", badging, re.M)
    require(package is not None, "The APK has no readable package/version metadata.")
    actual = {"applicationId": package[1], "versionCode": int(package[2]), "versionName": package[3]}
    for key in ("applicationId", "versionCode", "versionName"):
        require(actual[key] == metadata[key], f"The built APK {key} does not match this source's release metadata.")
    for label, key in (("sdkVersion", "minSdk"), ("targetSdkVersion", "targetSdk")):
        match = re.search(rf"^{label}:'(\d+)'", badging, re.M)
        require(match is not None and int(match[1]) == metadata[key], f"The built APK {key} does not match release metadata.")
        actual[key] = int(match[1])
    debuggable = bool(re.search(r"^application-debuggable(?:\s|$)", badging, re.M))
    require(debuggable == (kind == "debug"), "The APK's debuggable flag does not match its artifact label.")
    actual["debuggable"] = debuggable
    require("launchable-activity:" in badging, "The APK has no launchable activity.")
    permissions = set(re.findall(r"^uses-permission(?:-sdk-\d+)?: name='([^']+)'", badging, re.M))
    require(permissions == {"android.permission.INTERNET", "android.permission.ACCESS_NETWORK_STATE"},
            "The APK's permissions changed; review them before changing the release check.")
    return actual


def check_signer(succeeded, output, kind, expected):
    if kind == "unsigned":
        require(not succeeded, "An unsigned artifact unexpectedly has a valid signature; do not mislabel it.")
        return None
    require(succeeded, "The APK signature did not verify for the supported Android versions.")
    certs = re.findall(r"^Signer #\d+ certificate SHA-256 digest:\s*([0-9a-fA-F:]+)\s*$", output, re.M)
    require(len(certs) == 1, "Expected exactly one APK signing certificate.")
    actual = fingerprint(certs[0])
    if kind == "signed":
        pinned = fingerprint(expected or "")
        require(actual != OLD_DEBUG_CERT, "The old Android debug certificate cannot be used for a store release.")
        require(not re.search(r"^Signer #\d+ certificate DN:.*CN\s*=\s*Android Debug(?:,|$)", output, re.M | re.I),
                "An Android debug certificate cannot be used for a store release.")
        require(actual == pinned, "The APK signer does not match the owner's pinned release certificate.")
    return actual


def check_archive(apk):
    with zipfile.ZipFile(apk) as archive:
        for name in archive.namelist():
            require(not name.lower().endswith((".jks", ".keystore", ".p12", ".pfx", ".key", ".pem")),
                    "The APK unexpectedly contains a signing/key file; review its assets.")
        require(archive.testzip() is None, "The APK contains a corrupt ZIP member.")


def run(command):
    return subprocess.run([str(part) for part in command], capture_output=True, text=True, check=False)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apk", required=True, type=Path)
    parser.add_argument("--metadata", required=True, type=Path)
    parser.add_argument("--build-tools", required=True, type=Path)
    parser.add_argument("--kind", required=True, choices=("debug", "unsigned", "signed"))
    parser.add_argument("--report", required=True, type=Path)
    args = parser.parse_args()
    metadata = json.loads(args.metadata.read_text())
    check_archive(args.apk)
    badging = run([args.build_tools / "aapt2", "dump", "badging", args.apk])
    require(badging.returncode == 0, "aapt2 could not read the built APK.")
    package = check_badging(badging.stdout, metadata, args.kind)
    aligned = run([args.build_tools / "zipalign", "-c", "4", args.apk])
    require(aligned.returncode == 0, "The APK is not correctly ZIP aligned.")
    signing = run([args.build_tools / "apksigner", "verify", "--verbose", "--print-certs",
                   "--min-sdk-version", str(metadata["minSdk"]), args.apk])
    signer = check_signer(signing.returncode == 0, signing.stdout, args.kind,
                          os.environ.get("FIRE_TV_CERT_SHA256"))
    source = run(["git", "rev-parse", "HEAD"])
    require(source.returncode == 0 and re.fullmatch(r"[0-9a-f]{40}\n?", source.stdout) is not None,
            "Cannot establish the checked-out source commit.")
    with args.apk.open("rb") as apk_file:
        apk_digest = hashlib.file_digest(apk_file, "sha256").hexdigest()
    report = {
        "schemaVersion": 1,
        "checkedAt": datetime.now(timezone.utc).isoformat(),
        "sourceCommit": source.stdout.strip(),
        "artifactKind": args.kind,
        "apk": args.apk.name,
        "apkSha256": apk_digest,
        "bytes": args.apk.stat().st_size,
        "package": package,
        "webOrigin": metadata["webOrigin"],
        "certificateSha256": signer,
        "androidBuildTools": args.build_tools.name,
        "physicalDeviceTesting": "Not established by this check",
        "appstoreApproval": "Not submitted by this workflow"
    }
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(report, indent=2) + "\n")
    print(f"PASS: {args.kind} APK — {package['applicationId']} {package['versionName']} / code {package['versionCode']}")
    print(f"APK SHA-256: {report['apkSha256']}")
    if signer:
        print(f"Certificate SHA-256: {signer}")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, KeyError, zipfile.BadZipFile) as error:
        print(f"FAIL: {error}", file=sys.stderr)
        sys.exit(1)
