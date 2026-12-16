# Installing the Jambaloop Fire Stick app with Downloader

**12 December 2026, updated 16 December 2026 for the 1.5 test build.** How to put the Jambaloop TV app on an
Amazon Fire TV Stick using the free **Downloader** app, and how to move from an older app (1.1, or the 1.4
test build) to the 1.5 test build.

## Do you need to reinstall at all?

Usually not. The app is a full-screen window onto the Jambaloop website, so game fixes arrive with
each website deploy. After a deploy, close the app completely (**Settings → Applications → Manage
Installed Applications → Jambaloop → Force stop**) and open it again.

Reinstall only to get the newer *app* itself. Version 1.5 adds four things over 1.1:
- Recovery: the app reopens the room if Fire OS stops the page.
- Wide launcher artwork.
- Remote Back handling: Back closes a web dialog before it leaves the page.
- Launch screen (new in 1.5): the Jambaloop logo shows from the moment the app opens, instead of a plain
  navy screen while the page loads and the server wakes.

## Which file is which

| Address | Version | Notes |
|---|---|---|
| `https://jambaloop-family-test.onrender.com/tv.apk` | 1.1 (code 2) | The original public download, unchanged. |
| `https://jambaloop-family-test.onrender.com/tv-test.apk` | **1.5 (code 6)** | Test build for real-device checking. Replaced the 1.4 test build on 16 December 2026. |

**1.5 test build details** (from the GitHub `fire-tv-app` workflow, run 49153952478, built 13 December 2026):
- Built from source commit `9c7de3e`. No Fire TV app source has changed since.
- Version 1.5, version code 6, as reported by the workflow's own check of the built file.
- Debug-signed, package `com.rookiequest.jambaloop.tv`.
- Opens `https://jambaloop-family-test.onrender.com`.
- APK SHA-256 `8b48a77da8f96a5c462a5407185f813a636b93c2c53d4ef4d097406a2f423ee8` (660,633 bytes).
- Certificate SHA-256 `0f3d46ece037f74a3063cbc301afc2a4728a17701512e422ee7344be8cc37a90`.
- The earlier 1.4 test build (run 48667831094, commit `e77c2b2`, APK SHA-256
  `7e309a423743f3d1b2f569fbfee14907c0305e5a3b0f4398dbe273d93beae67e`) is no longer served.

**It has not yet been tested on a physical Fire Stick.** Note on the TV what works and what doesn't.

## Why the old app must be uninstalled first

The 1.1 app was signed with a debug key that no longer exists. Android only installs an update
signed with the same key as the installed app. Installing 1.5 over 1.1 therefore fails with
**"App not installed"**, so uninstall the old app first. The same applies if the 1.4 test build is
installed: 1.5 has a different debug key, so uninstall 1.4 before installing 1.5.

Each debug test build from GitHub gets a new signing key, so every future test build also needs an
uninstall first. That stops once the owner sets up a permanent release key, as described in
[the release setup](../fire-tv-app/RELEASE.md). After that, updates install over the top.

## Step by step

### 1. Get Downloader (one time)
1. On the Fire Stick home screen, choose **Find** (the magnifying glass) and search for **Downloader**.
2. Choose the orange **Downloader** app by AFTVnews, then **Get** (or **Download**), then **Open**.
3. If it asks for access to files or storage, choose **Allow**.

### 2. Allow Downloader to install apps (one time)
1. Go to **Settings → My Fire TV → Developer options → Install unknown apps**, then turn
   **Downloader** to **ON**.
   - Older Fire OS menus call this **Apps from Unknown Sources**, under **Developer options**.
2. If **Developer options** is missing: go to **Settings → My Fire TV → About**, highlight your
   device name (for example *Fire TV Stick 4K*) and press **Select** seven times. You'll see
   "You are now a developer". Go back and **Developer options** is there.

### 3. Remove the old Jambaloop app
**Settings → Applications → Manage Installed Applications → Jambaloop → Uninstall**, then confirm.

### 4. Download and install 1.5
1. Open **Downloader**. On the **Home** tab, select the address box.
2. Type `jambaloop-family-test.onrender.com/tv-test.apk` and choose **Go**.
   - If the site has been asleep, the download can take up to a minute to start.
3. When the download finishes, choose **Install**. When it says *App installed*, choose **Done**.
4. Downloader offers to delete the downloaded file. Choose **Delete**, then **Delete** again.
   The app stays installed; this only frees space.

### 5. Open it
Find **Jambaloop** under **Your Apps & Channels**, or **Settings → Applications → Manage Installed
Applications → Jambaloop → Launch application**. To pin it to the home row, highlight it, press the
menu button (☰) and choose **Move**.

## What to check on the TV
- On opening, the Jambaloop logo appears straight away on navy (no plain blue screen first), and the
  page takes over without a flash.
- The launcher tile shows the wide Jambaloop artwork.
- **Host a party** works with the remote. Phones join by QR code and by typing the code.
- Remote **Back** closes an open guide or dialog first, then goes back a page.
- Leave the app on a room, open something heavy (or let the Stick sleep briefly), then return.
  The app should come back to the same room.
- Note the Fire OS version (**Settings → My Fire TV → About**) alongside anything that goes wrong.

## Going back to 1.1
Uninstall Jambaloop again (step 3), then repeat step 4 with `jambaloop-family-test.onrender.com/tv.apk`.
