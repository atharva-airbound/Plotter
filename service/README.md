# Running Plotter as a Windows service

Plotter runs under [NSSM](https://nssm.cc) (the Non-Sucking Service Manager),
which wraps the `bun` process as a proper Windows service that starts at boot and
restarts on crash.

## Install

Open **PowerShell as Administrator** in the project root and run:

```powershell
.\service\install-service.ps1            # default port 5005
.\service\install-service.ps1 -Port 8080 # custom port
```

The script will:

1. Locate `bun` (must be on PATH — install from https://bun.sh).
2. Install NSSM via `winget install NSSM.NSSM` if it isn't already present.
   The script locates `nssm.exe` directly under winget's install folder, so it
   works even in an elevated shell that hasn't picked up winget's PATH entry.
3. Run `bun install` and `bun run build`.
4. Register and start the `Plotter` service (auto-start, auto-restart).

Then open <http://localhost:5005>.

## Manage

```powershell
Get-Service Plotter                 # status
Restart-Service Plotter             # restart
nssm restart Plotter               # restart via NSSM
.\service\uninstall-service.ps1     # stop + remove
```

## Logs

stdout/stderr are written (with rotation) to:

```
data\logs\service.out.log
data\logs\service.err.log
```

## Updating the app

After pulling changes, rebuild and restart:

```powershell
bun install; bun run build; Restart-Service Plotter
```

## Notes

- The service runs as `LocalSystem` by default. To run under your user account
  (e.g. so saved data lives under your profile), set credentials in NSSM:
  `nssm set Plotter ObjectName ".\YourUser" "password"`.
- The SQLite database and uploads live in `data\` under the project root. Back up
  that folder to preserve saved sessions.
- Prefer not to install a system service? You can instead run a scheduled task at
  logon: `schtasks /create /tn Plotter /tr "\"<bun path>\" run start" /sc onlogon`.
