param(
  [string]$BaseUrl = 'http://localhost:5105',
  [Parameter(Mandatory = $true)][string]$Email,
  [Parameter(Mandatory = $true)][string]$Password
)
$ErrorActionPreference = 'Stop'
$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
function Invoke-CheckedGet([string]$Path) {
  $result = Invoke-RestMethod -Method Get -Uri "$BaseUrl$Path" -WebSession $session
  if ($result.success -ne $true) { throw "API returned failure for $Path`: $($result.message)" }
  Write-Host "PASS GET $Path" -ForegroundColor Green
  return $result.data
}
try {
  $payload = @{ username = $Email; password = $Password } | ConvertTo-Json
  $login = Invoke-RestMethod -Method Post -Uri "$BaseUrl/api/User/Login" -WebSession $session -ContentType 'application/json' -Body $payload
  if ($login.success -ne $true) { throw "Login failed: $($login.message)" }
  Write-Host 'PASS POST /api/User/Login' -ForegroundColor Green
  $current = Invoke-CheckedGet '/api/User/CurrentUser'
  $filters = Invoke-CheckedGet '/api/Category/filters'
  $categories = Invoke-CheckedGet '/api/Category'
  $users = Invoke-CheckedGet '/api/User/AssignableUsers?pageSize=10'
  $tasks = Invoke-CheckedGet '/api/TaskItem?page=1&pageSize=10'
  if ($tasks.items.Count -gt 0) {
    $taskId = $tasks.items[0].id
    $item = Invoke-CheckedGet "/api/TaskItem/$taskId"
    $checklist = Invoke-CheckedGet "/api/CheckList/$taskId"
    $comments = Invoke-CheckedGet "/api/Comment/$taskId"
    $attachments = Invoke-CheckedGet "/api/Attachment/$taskId"
  }
  $logout = Invoke-RestMethod -Method Post -Uri "$BaseUrl/api/User/Logout" -WebSession $session
  if ($logout.success -ne $true) { throw 'Logout request failed' }
  Write-Host 'PASS POST /api/User/Logout' -ForegroundColor Green
  Write-Host 'Read-only smoke checks passed. Verify mutating endpoints separately using a test database.' -ForegroundColor Green
} catch {
  Write-Error "Smoke test failed: $($_.Exception.Message)"
  exit 1
}
