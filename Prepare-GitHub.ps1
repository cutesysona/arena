param([string]$RepoFolder)
$ErrorActionPreference = 'Stop'
$source = $PSScriptRoot
if (-not $RepoFolder) { $RepoFolder = Read-Host 'Full path of your local cutesysona/arena GitHub clone' }
$repo = (Resolve-Path -LiteralPath $RepoFolder).Path
if ($repo -eq $source) { throw 'Use a separate Git clone, not the extracted ZIP folder.' }
foreach ($program in @('git','node','npm.cmd')) {
    if (-not (Get-Command $program -ErrorAction SilentlyContinue)) { throw "Install $program and reopen VS Code." }
}
function Run([string]$Exe, [string[]]$Argv) {
    & $Exe @Argv
    if ($LASTEXITCODE -ne 0) { throw "$Exe failed. Stop and review the message." }
}
Push-Location $repo
try {
    if (-not (Test-Path .git)) { throw 'This is not a Git clone.' }
    if (git status --porcelain) { throw 'Clone has unsaved changes. Back them up/commit them first.' }
    $remote = git remote get-url origin
    if ($remote -notmatch '(github\.com[/:]cutesysona/arena)(\.git)?$') { throw "Unexpected GitHub remote: $remote" }
    $privateFiles = git ls-files | Where-Object { $_ -match '(^|/)\.env($|\.(?!example$))|\.sqlite($|[-.])|\.pem$|\.key$' }
    if ($privateFiles) { throw 'Private data appears tracked in this repo. Back it up privately and remove it from tracking before continuing. Do not push database files or credentials.' }
    Run 'node' @((Join-Path $source 'lib\verify-release.js'))
    Run 'git' @('switch','-c','arenapass-v6-1-community-pages')
    $files = @('.gitattributes','.dockerignore','.env.example','.gitignore','FREE_LAUNCH.md','ADSENSE-DEPLOY.md','CREDITS.md','Caddyfile','Dockerfile','ArenaPass_Go_Live.md','HOSTING.md','LICENSES.txt','README.md','START_HERE.txt','Start-Windows.cmd','Prepare-GitHub.ps1','compose.yaml','games.json','lib','package-lock.json','package.json','public','render.yaml','server.js','restore.cjs','import-postgres.cjs','UPDATE.md','VOICE_HELP.md','POSTGRES_TEST_RESULTS.txt')
    $files += @(Get-ChildItem -LiteralPath $source -Filter 'test*.cjs' | ForEach-Object Name)
    foreach ($file in $files) { Copy-Item -LiteralPath (Join-Path $source $file) -Destination $repo -Recurse -Force }
    Run 'node' @('lib/verify-release.js')
    Run 'npm.cmd' @('ci','--ignore-scripts')
    Run 'npm.cmd' @('test')
    Run 'git' @('rm','--ignore-unmatch','--','lib/paytm.js','test-checkout.cjs','test-paytm-response.cjs')
    Run 'git' (@('add','--') + $files)
    Run 'node' @('lib/verify-release.js','--staged')
    Run 'git' @('diff','--cached','--stat')
    Write-Host 'Update is staged on arenapass-v6-1-community-pages. Review, commit and push this branch only when ready.'
    Write-Host 'git commit -m "ArenaPass 6.1 free community"'
    Write-Host 'git push -u origin arenapass-v6-1-community-pages'
    Write-Host 'Then open a pull request into the branch used by your hosting service.'
} finally { Pop-Location }
