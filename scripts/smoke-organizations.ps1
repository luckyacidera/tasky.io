param([string]$BaseUrl='http://localhost:5105')
$ErrorActionPreference='Stop'
$config=Get-Content "$env:LOCALAPPDATA\TaskyLocal\config.json" | ConvertFrom-Json
$admin=New-Object Microsoft.PowerShell.Commands.WebRequestSession
function Request($session,[string]$method,[string]$path,$body=$null,[int]$expected=200) {
  $options=@{Uri="$BaseUrl/api$path";Method=$method;WebSession=$session;SkipHttpErrorCheck=$true}
  if($null -ne $body){$options.ContentType='application/json';$options.Body=$body|ConvertTo-Json -Depth 10}
  $response=Invoke-WebRequest @options
  if([int]$response.StatusCode -ne $expected){throw "$method $path expected $expected, got $($response.StatusCode): $($response.Content)"}
  Write-Host "PASS $method $path ($expected)"
  return ($response.Content | ConvertFrom-Json).data
}
$null=Request $admin POST '/User/Login' @{username=$config.AdminEmail;password=$config.AdminPassword}
$suffix=[DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
$password='Sample!'+[Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(12))
$accounts=@()
foreach($person in @(@('Alex','Morgan'),@('Jamie','Chen'),@('Sam','Rivera'),@('Taylor','Brooks'))) {
 $email="$($person[0].ToLower()).$suffix@tasky.local"
 $null=Request $admin POST '/User/Register' @{firstName=$person[0];lastName=$person[1];username=$email;password=$password}
 $session=New-Object Microsoft.PowerShell.Commands.WebRequestSession
 $null=Request $session POST '/User/Login' @{username=$email;password=$password}
 $user=Request $session GET '/User/CurrentUser'
 $accounts+=@{Email=$email;Session=$session;Id=$user.id;Name=($person -join ' ')}
}
$leader=$accounts[0];$member=$accounts[1];$outsider=$accounts[2];$pending=$accounts[3]
$null=Request $leader.Session POST '/Organizations' @{name='Unauthorized org'} 403
$application=Request $leader.Session POST '/Organizations/applications' @{reason='I would like to lead the sample product team and organize our upcoming design and development work.'}
$null=Request $leader.Session POST '/Organizations/applications' @{reason='A duplicate application should be blocked by the backend.'} 409
$null=Request $member.Session GET '/Organizations/applications' $null 403
$null=Request $member.Session POST "/Organizations/applications/$($application.id)/decision" @{approve=$true} 403
$null=Request $admin POST "/Organizations/applications/$($application.id)/decision" @{approve=$true}
$null=Request $admin POST "/Organizations/applications/$($application.id)/decision" @{approve=$true} 409
$org=Request $leader.Session POST '/Organizations' @{name='[Sample] Product Studio'}
$details=Request $leader.Session GET "/Organizations/$($org.id)"
$oldCode=$details.inviteCode
$null=Request $member.Session POST '/Organizations/join' @{code=$oldCode}
$null=Request $member.Session POST '/Organizations/join' @{code=$oldCode}
$null=Request $member.Session POST "/Organizations/$($org.id)/refresh-code" @{} 403
$null=Request $outsider.Session GET "/Organizations/$($org.id)" $null 404
$null=Request $leader.Session POST "/Organizations/$($org.id)/refresh-code" @{}
$details=Request $leader.Session GET "/Organizations/$($org.id)"
if($details.members.Count -ne 2){throw 'Code refresh changed membership.'}
$null=Request $outsider.Session POST '/Organizations/join' @{code=$oldCode} 400
$filters=Request $admin GET '/Category/filters'
if(!$filters.categories.Count){$null=Request $admin POST '/Category' @{name='Sample projects'} 201;$filters=Request $admin GET '/Category/filters'}
$payload=@{title='[Sample] Organization access check';description='Sample organization task';organizationId=$org.id;categoryId=$filters.categories[0].id;priorityId=3;statusId=2;dueDate=[DateTime]::UtcNow.AddDays(3).ToString('o');assignedUserIds=@($member.Id)}
$task=Request $leader.Session POST '/TaskItem' $payload 201
if($task.organizationId -ne $org.id){throw 'Task organization was not saved.'}
$null=Request $member.Session GET "/TaskItem/$($task.id)"
$null=Request $outsider.Session GET "/TaskItem/$($task.id)" $null 403
$null=Request $leader.Session POST "/TaskAssignment/$($task.id)" @{userId=$outsider.Id} 400
$payload.assignedUserIds=@($outsider.Id)
$null=Request $leader.Session POST '/TaskItem' $payload 400
$payload.assignedUserIds=@($member.Id)
$null=Request $member.Session POST '/TaskItem' $payload 403
$own=Request $member.Session GET "/TaskItem?organizationId=$($org.id)&pageSize=200"
if($own.totalCount -ne 1 -or $own.items[0].organizationId -ne $org.id){throw 'Organization task filter failed.'}
$other=Request $outsider.Session GET "/TaskItem?organizationId=$($org.id)&pageSize=200"
if($other.totalCount -ne 0){throw 'Tasks leaked to an unrelated user.'}
$null=Request $outsider.Session POST '/Organizations/join' @{code=$details.inviteCode}
$second=Request $admin POST '/Organizations' @{name='[Sample] Launch Team'}
$secondDetails=Request $admin GET "/Organizations/$($second.id)"
$null=Request $member.Session POST '/Organizations/join' @{code=$secondDetails.inviteCode}
$payload.organizationId=$second.id;$payload.title='[Sample] Prepare launch brief';$payload.statusId=1;$payload.priorityId=2
$secondTask=Request $admin POST '/TaskItem' $payload 201
$workspace=Request $member.Session GET '/Organizations'
if($workspace.organizations.Count -ne 2){throw 'Member organizations are not separated.'}
$rejected=Request $outsider.Session POST '/Organizations/applications' @{reason='I want to organize the sample marketing group and coordinate launch activities.'}
$null=Request $admin POST "/Organizations/applications/$($rejected.id)/decision" @{approve=$false}
$null=Request $outsider.Session POST '/Organizations/applications' @{reason='I have revised my plan and want to coordinate our sample marketing launch team.'}
$null=Request $pending.Session POST '/Organizations/applications' @{reason='I would like to lead a sample operations team with clear ownership and weekly goals.'}
# Keep clearly marked sample data available for exploring the new UI.
for($i=0;$i -lt 5;$i++) {
 $payload.organizationId=$org.id;$payload.title=@('[Sample] Explore onboarding','[Sample] Review mobile layouts','[Sample] Design task filters','[Sample] Write product guidelines','[Sample] Accessibility review')[$i]
 $payload.statusId=($i%4)+1;$payload.priorityId=($i%3)+1;$payload.assignedUserIds=@($leader.Id,$member.Id);$payload.dueDate=[DateTime]::UtcNow.AddDays($i+1).ToString('o')
 $created=Request $leader.Session POST '/TaskItem' $payload 201
 $checklist=Request $leader.Session POST "/Checklist/$($created.id)" @{items=@(@{description='Review requirements'},@{description='Create first version'},@{description='Share for review'})}
 $items=Request $leader.Session GET "/Checklist/$($created.id)"
 foreach($item in @($items | Select-Object -First ($i%3))){$null=Request $leader.Session PATCH "/Checklist/$($item.id)/toggle"}
}
$accounts | ForEach-Object {@{Name=$_.Name;Email=$_.Email;Password=$password}} | ConvertTo-Json | Set-Content "$env:LOCALAPPDATA\TaskyLocal\sample-accounts.json"
Write-Host 'Organization workflow checks passed: approval, permissions, code rotation, membership, and task isolation.'
