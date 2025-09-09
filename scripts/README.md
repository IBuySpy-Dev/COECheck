# COECheck Cleanup Scripts

This directory contains scripts to help clean up the COECheck codebase by removing test, debug, and temporary files.

## Scripts Available

### 1. `quick-cleanup.ps1` - Safe, Conservative Cleanup

**Recommended for first-time cleanup**

Removes only the most obvious test and debug files with minimal risk:

- Basic test HTML files
- Debug pages
- Simple test scripts
- Temporary directories

```powershell
# Preview what would be removed
.\scripts\quick-cleanup.ps1 -WhatIf

# Perform safe cleanup
.\scripts\quick-cleanup.ps1
```

### 2. `cleanup-codebase.ps1` - Comprehensive Cleanup

**Use after reviewing what will be removed**

Performs thorough cleanup including:

- All test and debug files
- Redundant configuration files
- MSAL test pages
- Temporary artifacts
- Updates .gitignore

```powershell
# Preview all changes (recommended first)
.\scripts\cleanup-codebase.ps1 -WhatIf

# Perform cleanup with confirmation prompt
.\scripts\cleanup-codebase.ps1

# Skip confirmation (use with caution)
.\scripts\cleanup-codebase.ps1 -Force

# Verbose output
.\scripts\cleanup-codebase.ps1 -Verbose
```

## What Gets Removed

### Test & Debug Files (~35KB)

- `app/*test*.html` - Test pages
- `app/*debug*.html` - Debug pages
- `app/test-*.js` - Test scripts
- `public/msal-*.html` - MSAL test pages
- `public/debug-*.html` - Debug pages

### Configuration Files (~1.3KB)

- `jest.absolute.config.js` - Redundant Jest config
- `jest.simple.config.js` - Redundant Jest config
- Keeps main `jest.config.js`

### Temporary Directories (~1MB)

- `.temp/artifacts/` - Test artifacts
- `.temp/logs/` - Log files

## Safety Features

- **Dry-run mode** (`-WhatIf`) to preview changes
- **Confirmation prompts** before deletion
- **File size reporting** to see space freed
- **Error handling** with detailed logging
- **.gitignore updates** to prevent re-adding cleaned files

## Recommended Workflow

1. **Start with quick cleanup:**

   ```powershell
   .\scripts\quick-cleanup.ps1 -WhatIf
   .\scripts\quick-cleanup.ps1
   ```

2. **Review comprehensive cleanup:**

   ```powershell
   .\scripts\cleanup-codebase.ps1 -WhatIf
   ```

3. **Run full cleanup if satisfied:**

   ```powershell
   .\scripts\cleanup-codebase.ps1
   ```

4. **Commit the changes:**
   ```powershell
   git add .
   git commit -m "chore: cleanup test and debug files"
   ```

## Recovery

If you accidentally remove needed files:

- Use `git checkout HEAD -- <filename>` to restore individual files
- Use `git reset --hard HEAD` to restore everything (loses all uncommitted changes)

## File Sizes (Approximate)

- **Total cleanup**: ~1.2 MB
- **Quick cleanup**: ~35 KB
- **Full cleanup**: ~1.2 MB

Files are automatically excluded from future deployment packages via `app/zip-exclude.txt`.
