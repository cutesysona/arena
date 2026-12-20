# First publish only. Uses GitHub's browser login and creates a NEW private repository.
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
foreach ($program in @('git','gh','node','npm.cmd')) {
    if (-not (Get-Command $program -ErrorAction SilentlyContinue)) {
        throw "Install $program and reopen VS Code. See ArenaPass_Go_Live.md."
    }
}
function Invoke-ArenaCommand {
    param([string]$Exe, [string[]]$Arguments)
    & $Exe @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Exe failed. No further steps will run." }
}
if (Test-Path .git) { throw "This folder already has Git history. Use a fresh extraction or review the remote manually." }
Invoke-ArenaCommand 'npm.cmd' @('ci','--ignore-scripts')
Invoke-ArenaCommand 'npm.cmd' @('test')
gh auth status --hostname github.com
if ($LASTEXITCODE -ne 0) {
    Invoke-ArenaCommand 'gh' @('auth','login','--hostname','github.com','--web','--git-protocol','https')
}
$login = gh api user --jq .login
if ($LASTEXITCODE -ne 0 -or $login -ne 'cutesysona') { throw "Please sign into cutesysona using gh auth login." }
Invoke-ArenaCommand 'gh' @('auth','setup-git','--hostname','github.com')
Invoke-ArenaCommand 'git' @('init','-b','main')
$paths = @('add','--','.dockerignore','.env.example','.gitignore','CREDITS.md','Caddyfile','Dockerfile','ArenaPass_Go_Live.md','HOSTING.md','LICENSES.txt','README.md','START_HERE.txt','Start-Windows.cmd','Publish-GitHub.ps1','compose.yaml','games.json','lib','package-lock.json','package.json','public','render.yaml','server.js','test*.cjs')
Invoke-ArenaCommand 'git' $paths
$files = git diff --cached --name-only
if ($LASTEXITCODE -ne 0 -or ($files -match '(^|/)(\.env$|node_modules/)|\.sqlite|\.pem$|\.key$')) { throw "Review staged files before continuing." }
Invoke-ArenaCommand 'git' @('status','--short')
Invoke-ArenaCommand 'git' @('-c','user.name=cutesysona','-c','user.email=cutesysona@users.noreply.github.com','commit','-m','ArenaPass 4.4 private pilot')
Invoke-ArenaCommand 'gh' @('repo','create','cutesysona/ArenaPass','--private','--source=.','--remote=origin','--push')
Write-Host 'Private repository created. Continue with Render in ArenaPass_Go_Live.md.'
