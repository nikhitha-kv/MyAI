# GitHub Publishing Instructions

The local Git repository has been prepared cleanly with `.gitignore` excluding:
- `node_modules/`, `.expo/`, `android/`, `ios/`
- `dist/` and `*.apk` (release & debug APKs are kept outside the source repository unless explicitly requested)
- `keystore/`, `*.jks`, `*.keystore` (no signing keys committed)
- `.env` and `.env*.local` (no secrets or credentials committed)

## Before Pushing

1. Verify tracked files contain no secrets, keystores, or personal data:
   ```bash
   git status
   git log --oneline -n 5
   ```
2. Confirm the remote repository URL (`origin` is currently set to `https://github.com/nikhitha-kv/MyAI.git`) and whether you want the repository **public** or **private**.
3. Push only after confirming:
   ```bash
   git push -u origin main
   ```
