#!/usr/bin/env python3
"""Check the native launch paths, including Fire TV's ordinary-icon fallback."""

import argparse
from pathlib import Path
import struct
import xml.etree.ElementTree as ET


ANDROID = "{http://schemas.android.com/apk/res/android}"


def tv_resource(res, reference):
    kind, name = reference.removeprefix("@").split("/", 1)
    # The Fire TV UI uses television mode at xhdpi or tvdpi. The xhdpi
    # resource scales proportionally on tvdpi devices.
    for folder in (f"{kind}-television-xhdpi", f"{kind}-television", f"{kind}-xhdpi", kind):
        path = res / folder / f"{name}.png"
        if path.is_file():
            return path
    raise AssertionError(f"Missing TV image for {reference}")


def check(project):
    main = project / "app/src/main"
    application = ET.parse(main / "AndroidManifest.xml").getroot().find("application")
    launchers = [activity for activity in application.findall("activity") if any(
        category.get(ANDROID + "name") in (
            "android.intent.category.LAUNCHER", "android.intent.category.LEANBACK_LAUNCHER"
        ) for category in activity.findall("intent-filter/category")
    )]
    assert launchers, "No native launcher activity"
    for component in [application, *launchers]:
        for attribute in ("icon", "banner"):
            reference = component.get(ANDROID + attribute) or application.get(ANDROID + attribute)
            assert reference, f"Missing native {attribute}"
            path = tv_resource(main / "res", reference)
            data = path.read_bytes()
            assert data[:8] == b"\x89PNG\r\n\x1a\n", f"Not PNG: {path}"
            width, height, depth, colour = struct.unpack(">IIBB", data[16:26])
            assert width * 9 == height * 16, f"TV {attribute} is {width}x{height}; expected 16:9: {path}"
            assert width >= 320 and height >= 180, f"TV {attribute} is too small: {path}"
            assert depth == 8 and colour == 2, f"TV {attribute} must be opaque RGB: {path}"
    print("PASS: application and launcher icon/banner resolve to opaque 16:9 TV artwork.")
    check_launch_screen(main)


def check_launch_screen(main):
    """The window background is the website's splash picture: opaque, 16:9, full HD (art/build_launch_splash.mjs)."""
    styles = ET.parse(main / "res/values/styles.xml").getroot()
    theme = next(style for style in styles.findall("style") if style.get("name") == "Fullscreen")
    background = next(item.text for item in theme.findall("item") if item.get("name") == "android:windowBackground")
    assert background == "@drawable/launch_splash", f"Launch screen is {background}"
    path = main / "res/drawable-nodpi/launch_splash.png"
    data = path.read_bytes()
    assert data[:8] == b"\x89PNG\r\n\x1a\n", f"Not PNG: {path}"
    width, height, depth, colour = struct.unpack(">IIBB", data[16:26])
    assert (width, height) == (1920, 1080), f"Launch screen is {width}x{height}; expected 1920x1080"
    assert depth == 8 and colour == 2, "Launch screen must be opaque RGB"
    print("PASS: the launch screen is the opaque 1920x1080 splash picture.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", type=Path, default=Path(__file__).resolve().parents[1])
    check(parser.parse_args().project)
