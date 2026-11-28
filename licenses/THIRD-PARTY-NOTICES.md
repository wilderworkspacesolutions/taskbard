# Third-party notices

Taskbard itself is MIT licensed (see ../LICENSE). It includes the following third-party software.

## libuiohook (LGPL-3.0 or later)

Copyright (C) 2006-2023 Alexander Barker. https://github.com/kwhat/libuiohook

libuiohook is compiled into the native module `uiohook_napi.node`, which ships as a separate file in
`resources/app.asar.unpacked/node_modules/uiohook-napi/prebuilds/win32-x64/`. You may replace that file
with your own build of uiohook-napi and libuiohook. The full licence texts are in this folder:
LGPL-3.0.txt and GPL-3.0.txt. Source code: https://github.com/kwhat/libuiohook and
https://github.com/SnosMe/uiohook-napi (the version used is listed in package-lock.json).

## uiohook-napi (MIT)

Copyright (c) 2020 Alexander Drozdov. https://github.com/SnosMe/uiohook-napi

## Electron (MIT) and Chromium

Copyright (c) Electron contributors, Copyright (c) 2013-2020 GitHub Inc. Electron's licence and the
Chromium licences ship next to Taskbard.exe as LICENSE.electron.txt and LICENSES.chromium.html.
