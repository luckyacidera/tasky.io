param([string]$BaseUrl='http://localhost:5105')
$ErrorActionPreference='Stop'
function Request($session,[string]$method,[string]$path,$body=$null,[int]$expected=200) {
 $options=@{Uri="$BaseUrl/api$path";Method=$method;WebSession=$session;SkipHttpErrorCheck=$true}
 if($null -ne $body){$options.ContentType='application/json';$options.Body=$body|ConvertTo-Json -Depth 12}
 $response=Invoke-WebRequest @options
 if([int]$response.StatusCode -ne $expected){throw "$method $path expected $expected, got $($response.StatusCode): $($response.Content)"}
 Write-Host "PASS $method $path ($expected)"
 return ($response.Content|ConvertFrom-Json).data
}
$config=Get-Content "$env:LOCALAPPDATA\TaskyLocal\config.json"|ConvertFrom-Json
$admin=New-Object Microsoft.PowerShell.Commands.WebRequestSession
$null=Request $admin POST '/User/Login' @{username=$config.AdminEmail;password=$config.AdminPassword}
$accounts=Get-Content "$env:LOCALAPPDATA\TaskyLocal\sample-accounts.json"|ConvertFrom-Json
$people=@()
foreach($account in $accounts){$session=New-Object Microsoft.PowerShell.Commands.WebRequestSession;$null=Request $session POST '/User/Login' @{username=$account.Email;password=$account.Password};$user=Request $session GET '/User/CurrentUser';$people+=@{Session=$session;Id=$user.id}}
$leader=$people[0];$checker=$people[1];$other=$people[2]
$workspace=Request $leader.Session GET '/Organizations'
$org=$workspace.organizations|Where-Object isOwner|Select-Object -First 1
$filters=Request $admin GET '/Category/filters'
$payload=@{title='[Sample] Shared checklist ownership';description='A shared task demonstrating completion attribution and protected checkboxes.';organizationId=$org.id;categoryId=$filters.categories[0].id;priorityId=3;statusId=2;dueDate=[DateTime]::UtcNow.AddDays(4).ToString('o');assignedUserIds=@($leader.Id,$checker.Id,$other.Id)}
$task=Request $leader.Session POST '/TaskItem' $payload 201
$null=Request $leader.Session POST "/Checklist/$($task.id)" @{items=@(@{description='Review the shared design brief'},@{description='Verify implementation together'},@{description='Approve the final handoff'})}
$items=Request $checker.Session GET "/Checklist/$($task.id)"
$item=$items[0]
$null=Request $checker.Session PATCH "/Checklist/$($item.id)/completion" @{isCompleted=$true;version=$item.version}
$current=(Request $checker.Session GET "/Checklist/$($task.id)" | Where-Object id -eq $item.id)
if($current.completedById -ne $checker.Id -or !$current.completedAt -or !$current.completedByName){throw 'Completion attribution missing.'}
$null=Request $other.Session PATCH "/Checklist/$($item.id)/completion" @{isCompleted=$false;version=$current.version} 403
$null=Request $other.Session PATCH "/Checklist/$($item.id)/toggle" $null 403
$null=Request $other.Session DELETE "/Checklist/$($item.id)" $null 403
$null=Request $checker.Session PATCH "/Checklist/$($item.id)/completion" @{isCompleted=$false;version=$item.version} 409
# An update containing forged attribution fields cannot change the recorded checker.
$null=Request $other.Session PUT "/Checklist/$($task.id)" @{items=@(@{id=$item.id;description='Review the shared design brief';completedById=$other.Id;isCompleted=$false})}
$current=(Request $checker.Session GET "/Checklist/$($task.id)" | Where-Object id -eq $item.id)
if(!$current.isCompleted -or $current.completedById -ne $checker.Id){throw 'Attribution changed through the edit endpoint.'}
# Editing task text preserves checklist IDs and completion ownership.
$read=Request $leader.Session GET "/TaskItem/$($task.id)"
$edit=@{organizationId=$org.id;title=$read.title;description=$read.description;categoryId=$read.categoryId;priorityId=$read.priorityId;statusId=$read.statusId;dueDate=$read.dueDate;assignedUserIds=@($leader.Id,$checker.Id,$other.Id);checklistItems=@($read.checklistItems)}
$null=Request $leader.Session PUT "/TaskItem/$($task.id)" $edit
$current=(Request $checker.Session GET "/Checklist/$($task.id)" | Where-Object id -eq $item.id)
if($current.id -ne $item.id -or $current.completedById -ne $checker.Id){throw 'Task edit replaced ownership or checklist IDs.'}
($edit.checklistItems | Where-Object id -eq $item.id).isCompleted=$false
$null=Request $leader.Session PUT "/TaskItem/$($task.id)" $edit 400
# Leader, checker, and admin can each reopen via the explicit completion endpoint.
foreach($actor in @($leader,$checker,@{Session=$admin})) {
 $current=(Request $checker.Session GET "/Checklist/$($task.id)" | Where-Object id -eq $item.id)
 $null=Request $actor.Session PATCH "/Checklist/$($item.id)/completion" @{isCompleted=$false;version=$current.version}
 $current=(Request $checker.Session GET "/Checklist/$($task.id)" | Where-Object id -eq $item.id)
 if($current.completedById -or $current.completedAt -or $current.isCompleted){throw 'Reopen did not clear completion.'}
 $null=Request $checker.Session PATCH "/Checklist/$($item.id)/completion" @{isCompleted=$true;version=$current.version}
}
# A personal-task creator is not allowed to undo someone else's completion.
$payload.organizationId=$null;$payload.title='[Test] Personal completion restrictions';$payload.assignedUserIds=@($checker.Id)
$personal=Request $leader.Session POST '/TaskItem' $payload 201
try {
 $null=Request $leader.Session POST "/Checklist/$($personal.id)" @{items=@(@{description='Confirm personal task behavior'})}
 $personalItem=(Request $checker.Session GET "/Checklist/$($personal.id)")[0]
 $null=Request $checker.Session PATCH "/Checklist/$($personalItem.id)/completion" @{isCompleted=$true;version=$personalItem.version}
 $current=(Request $leader.Session GET "/Checklist/$($personal.id)" | Where-Object id -eq $personalItem.id)
 $null=Request $leader.Session PATCH "/Checklist/$($personalItem.id)/completion" @{isCompleted=$false;version=$current.version} 403
 $null=Request $leader.Session DELETE "/Checklist/$($personalItem.id)" $null 403
 $read=Request $leader.Session GET "/TaskItem/$($personal.id)"
 $edit=@{title=$read.title;description=$read.description;categoryId=$read.categoryId;priorityId=$read.priorityId;statusId=$read.statusId;dueDate=$read.dueDate;assignedUserIds=@($checker.Id);checklistItems=@()}
 $null=Request $leader.Session PUT "/TaskItem/$($personal.id)" $edit 403
} finally {$null=Request $admin DELETE "/TaskItem/$($personal.id)" $null 204}
@{TaskId=$task.id;ItemId=$item.id;OrganizationId=$org.id}|ConvertTo-Json|Set-Content "$env:LOCALAPPDATA\TaskyLocal\checklist-test.json"
Write-Host 'Checklist ownership, edit preservation, stale updates, and all three reopen permissions passed.'
