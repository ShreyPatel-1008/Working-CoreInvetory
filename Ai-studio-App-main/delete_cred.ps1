Add-Type -MemberDefinition @"
[DllImport("Advapi32.dll", EntryPoint = "CredDeleteW", CharSet = CharSet.Unicode, SetLastError = true)]
public static extern bool CredDelete(string target, int type, int reservedFlag);
"@ -Name 'Cred2' -Namespace 'PsUtils'

# The exact targets from cmdkey /list output
$targets = @(
    "git:https://github.com:ShreyPatel-1008",
    "git:https://github.com",
    "gh:github.com:ShreyPatel-1008",
    "gh:github.com"
)

foreach ($target in $targets) {
    # Type 1 = CRED_TYPE_GENERIC
    $result = [PsUtils.Cred2]::CredDelete($target, 1, 0)
    Write-Output "Deleted '$target': $result (Error: $([System.Runtime.InteropServices.Marshal]::GetLastWin32Error()))"
}
