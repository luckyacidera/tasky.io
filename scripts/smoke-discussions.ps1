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
function Upload($session,$taskId,[int]$expected=200){
 $response=Invoke-WebRequest "$BaseUrl/api/Attachment/$taskId/upload" -Method Post -WebSession $session -SkipHttpErrorCheck -Form @{file=(Get-Item 'client/public/tasky-logo.png');fileName='discussion-logo'}
 if([int]$response.StatusCode-ne$expected){throw "Upload expected $expected, got $($response.StatusCode): $($response.Content)"}
 Write-Host "PASS Upload ($expected)"
 return ($response.Content|ConvertFrom-Json).data
}
$config=Get-Content "$env:LOCALAPPDATA\TaskyLocal\config.json"|ConvertFrom-Json
$admin=New-Object Microsoft.PowerShell.Commands.WebRequestSession
$null=Request $admin POST '/User/Login' @{username=$config.AdminEmail;password=$config.AdminPassword}
$accounts=Get-Content "$env:LOCALAPPDATA\TaskyLocal\sample-accounts.json"|ConvertFrom-Json
$people=@()
foreach($account in $accounts){$session=New-Object Microsoft.PowerShell.Commands.WebRequestSession;$null=Request $session POST '/User/Login' @{username=$account.Email;password=$account.Password};$user=Request $session GET '/User/CurrentUser';$people+=@{Session=$session;Id=$user.id}}
$leader=$people[0];$member=$people[1];$other=$people[2]
$org=(Request $leader.Session GET '/Organizations').organizations|Where-Object isOwner|Select-Object -First 1
$details=Request $admin GET "/Organizations/$($org.id)"
if($details.isOwner){throw 'Admin was incorrectly made organization owner.'}
$workspace=Request $admin GET '/Organizations'
if(!($workspace.organizations|Where-Object id -eq $org.id)){throw 'Admin cannot list other organizations.'}
$null=Request $admin PATCH "/Organizations/$($org.id)/tab" @{hidden=$true}
$hidden=(Request $admin GET '/Organizations').organizations|Where-Object id -eq $org.id
if(!$hidden.isTabHidden){throw 'Admin tab preferences missing.'}
$null=Request $admin PATCH "/Organizations/$($org.id)/tab" @{hidden=$false}
if((Request $admin GET "/Organizations/$($org.id)").members.Count-ne$details.members.Count){throw 'Admin access changed membership.'}
$null=Request $other.Session GET '/Organizations/3' $null 404
$filters=Request $admin GET '/Category/filters'
$payload=@{title='[Test] Discussion permissions';description='Temporary discussion workflow verification';organizationId=$org.id;categoryId=$filters.categories[0].id;priorityId=1;statusId=1;assignedUserIds=@($member.Id)}
$task=Request $leader.Session POST '/TaskItem' $payload 201
$uploads=@()
try{
 $null=Request $admin POST "/Comment/$($task.id)" @{content='Administrator update on a task I am not assigned to.'} 201
 $null=Request $other.Session POST "/Comment/$($task.id)" @{content='Unrelated users must not be able to comment.'} 403
 $null=Upload $other.Session $task.id 403
 $file=Upload $member.Session $task.id;$uploads+=@{Session=$member.Session;Id=$file.id}
 $null=Request $admin POST "/Comment/$($task.id)" @{content='Cannot take ownership of another user upload.';attachmentIds=@($file.id)} 403
 $comment=Request $member.Session POST "/Comment/$($task.id)" @{content='Here is my file for the discussion.';attachmentIds=@($file.id)} 201
 $thread=Request $admin GET "/Comment/$($task.id)"
 $entry=$thread|Where-Object id -eq $comment.id
 if($entry.attachments.Count-ne1-or$entry.attachments[0].id-ne$file.id){throw 'Discussion attachment missing.'}
 $full=Request $admin GET "/TaskItem/$($task.id)"
 if(!(($full.comments|Where-Object id -eq $comment.id).attachments|Where-Object id -eq $file.id)){throw 'Task details lost discussion files.'}
 $null=Request $member.Session POST "/Comment/$($task.id)" @{content='Files cannot be reused across comments.';attachmentIds=@($file.id)} 403
 $null=Request $other.Session GET "/Attachment/download/$($file.id)" $null 403
 $adminFile=Upload $admin $task.id;$uploads+=@{Session=$admin;Id=$adminFile.id}
 $null=Request $admin POST "/Comment/$($task.id)" @{content='Administrator can attach files too.';attachmentIds=@($adminFile.id)} 201
 $null=Request $member.Session DELETE "/Comment/$($comment.id)"
 $remaining=Request $member.Session GET "/Attachment/$($task.id)"
 if(!($remaining|Where-Object id -eq $file.id)){throw 'Deleting comment unexpectedly removed the task attachment.'}
}finally{
 foreach($upload in $uploads){$null=Request $upload.Session DELETE "/Attachment/$($upload.Id)"}
 $null=Request $admin DELETE "/TaskItem/$($task.id)" $null 204
}
Write-Host 'Admin access, comments, attachment linking, protected downloads, and cleanup passed.'
