param([string]$BaseUrl='http://localhost:5105')
$ErrorActionPreference='Stop'
function Request($session,[string]$method,[string]$path,$body=$null,[int]$expected=200) {
 $options=@{Uri="$BaseUrl/api$path";Method=$method;WebSession=$session;SkipHttpErrorCheck=$true}
 if($null -ne $body){$options.ContentType='application/json';$options.Body=$body|ConvertTo-Json -Depth 12}
 $response=Invoke-WebRequest @options
 if([int]$response.StatusCode -ne $expected){throw "$method $path expected $expected, got $($response.StatusCode): $($response.Content)"}
 Write-Host "PASS $method $path ($expected)"
 if($response.Content){return ($response.Content|ConvertFrom-Json).data}
}
$config=Get-Content "$env:LOCALAPPDATA\TaskyLocal\config.json"|ConvertFrom-Json
$admin=New-Object Microsoft.PowerShell.Commands.WebRequestSession
$null=Request $admin POST '/User/Login' @{username=$config.AdminEmail;password=$config.AdminPassword}
$accounts=Get-Content "$env:LOCALAPPDATA\TaskyLocal\sample-accounts.json"|ConvertFrom-Json
$people=@();foreach($account in $accounts){$session=New-Object Microsoft.PowerShell.Commands.WebRequestSession;$null=Request $session POST '/User/Login' @{username=$account.Email;password=$account.Password};$user=Request $session GET '/User/CurrentUser';$people+=@{Session=$session;Id=$user.id}}
$leader=$people[0];$member=$people[1];$other=$people[2]
$org=(Request $leader.Session GET '/Organizations').organizations|Where-Object isOwner|Select-Object -First 1
function Assert-Hidden([bool]$hidden){$current=(Request $member.Session GET '/Organizations').organizations|Where-Object id -eq $org.id;if($current.isTabHidden -ne $hidden){throw "Expected tab hidden=$hidden"}}
$null=Request $member.Session PATCH "/Organizations/$($org.id)/tab" @{hidden=$true}
Assert-Hidden $true
$otherOrg=(Request $other.Session GET '/Organizations').organizations|Where-Object id -eq $org.id
if($otherOrg.isTabHidden){throw 'Hiding one member tab affected another member.'}
$null=Request $other.Session PATCH '/Organizations/3/tab' @{hidden=$true} 404
$filters=Request $admin GET '/Category/filters'
$payload=@{title='[Test] Organization tab restoration';description='Temporary task for tab preference checks';organizationId=$org.id;categoryId=$filters.categories[0].id;priorityId=1;statusId=1;dueDate=[DateTime]::UtcNow.AddDays(3).ToString('o');assignedUserIds=@($other.Id)}
$task=Request $leader.Session POST '/TaskItem' $payload 201
$second=$null
try {
 Assert-Hidden $true
 $payload.assignedUserIds=@($other.Id,$member.Id);$payload.checklistItems=@()
 $null=Request $leader.Session PUT "/TaskItem/$($task.id)" $payload
 Assert-Hidden $false
 $null=Request $member.Session PATCH "/Organizations/$($org.id)/tab" @{hidden=$true}
 $null=Request $leader.Session PUT "/TaskItem/$($task.id)" $payload
 Assert-Hidden $true
 $null=Request $leader.Session POST "/TaskAssignment/$($task.id)" @{userId=$member.Id} 201
 Assert-Hidden $true
 $payload.assignedUserIds=@($other.Id)
 $null=Request $leader.Session PUT "/TaskItem/$($task.id)" $payload
 $null=Request $leader.Session POST "/TaskAssignment/$($task.id)" @{userId=$member.Id} 201
 Assert-Hidden $false
 $null=Request $member.Session PATCH "/Organizations/$($org.id)/tab" @{hidden=$true}
 $payload.assignedUserIds=@($member.Id)
 $second=Request $leader.Session POST '/TaskItem' $payload 201
 Assert-Hidden $false
 $null=Request $member.Session PATCH "/Organizations/$($org.id)/tab" @{hidden=$true}
 Assert-Hidden $true
 $null=Request $member.Session PATCH "/Organizations/$($org.id)/tab" @{hidden=$false}
 Assert-Hidden $false
} finally {
 $null=Request $admin DELETE "/TaskItem/$($task.id)" $null 204
 if($second){$null=Request $admin DELETE "/TaskItem/$($second.id)" $null 204}
 $null=Request $member.Session PATCH "/Organizations/$($org.id)/tab" @{hidden=$false}
}
Write-Host 'Per-user persistence, membership authorization, manual restoration, and all new-assignment paths passed.'
