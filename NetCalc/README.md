# NetCalc 1.0 — Built by 99Labs

NetCalc is an offline-friendly networking calculator and learning application for students and practitioners.

## Desktop releases

The desktop app is packaged with Electron. Official installers are published on the GitHub Releases page after the Windows, Linux and macOS GitHub Actions builds all pass.

- Windows: `.exe` installer (NSIS).
- Linux: `.AppImage` and `.deb` packages.
- macOS: `.dmg` for Intel and Apple Silicon.

The macOS build is currently unsigned/not notarized. Windows builds are also unsigned, so SmartScreen may show an unknown-publisher warning.

## Browser/PWA use

The original browser version remains available. Extract the source folder and run `Run-NetCalc.bat` on Windows (Python 3 required), or serve the folder from a local static web server. The LAN launcher is intended only for a trusted private network.

## Developer setup

Requires Node.js 24 and npm.

```bash
npm install
npm test
npm start
```

Build locally on the matching operating system:

```bash
npm run dist:win    # Windows x64 NSIS installer
npm run dist:linux  # Linux x64 AppImage and .deb
npm run dist:mac    # macOS Intel and Apple Silicon DMGs
```

GitHub Actions runs the core tests on all three platforms before packaging. Pushing a version tag (`v*`) builds and publishes a GitHub Release only when all three platform jobs succeed.

## Learning library

- Networking Reference Book: a study guide plus 27 numbered chapters covering network fundamentals, OSI/TCP-IP, Ethernet and MAC addressing, ARP/NDP, IPv4/IPv6, CIDR, subnetting, FLSM/VLSM, switching, VLANs, STP, routing, OSPF/BGP, services, wireless, security, troubleshooting, Linux administration, packet capture, monitoring, WAN/cellular, cloud/data-centre networking, network architecture and 99Labs invention projects.
- Networking Cheat Book: 10 practical sections covering subnet masks, subnetting formulas, binary/hexadecimal, IPv4 ranges, ports, protocols, OSI, Linux commands, troubleshooting and network design/security.
- The Reference Book chapter navigation stays visible while reading. On smaller screens, the chapter list has its own compact scroll area.
- Both books include print-friendly output.

## Calculator and practice modules

The dashboard includes subnetting, CIDR, FLSM/VLSM, conversion, overlap, practice, exam and progress tools.

## Safe use

Examples use lab/documentation IP ranges where practical. Use configuration-changing commands only in a lab or on networks you are authorised to administer.

Built by 99Labs.
