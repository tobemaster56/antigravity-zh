on run
    set scriptPath to POSIX path of (path to resource "launch.mjs")
    try
        do shell script "export PATH=\"$HOME/.volta/bin:/opt/homebrew/bin:/usr/local/bin:$PATH\"; cd \"$HOME\" && node " & quoted form of scriptPath
        do shell script "/usr/bin/open -a /Applications/Antigravity.app"
    on error msg
        display alert "Antigravity 中文启动失败" message msg as warning
    end try
end run
