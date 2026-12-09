// "Play Block Universe.exe": the one file people double-click in the Windows
// folder version. It just starts the real app, which lives in "game files"
// (Electron needs lots of files next to its .exe, and that many files is
// confusing to look at). Built on GitHub's Windows computers with the C#
// compiler that comes with Windows (see .github/workflows/build.yml).
using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

[assembly: System.Reflection.AssemblyTitle("Block Universe")]
[assembly: System.Reflection.AssemblyProduct("Block Universe")]

static class Play
{
    [STAThread]
    static void Main()
    {
        string dir = AppDomain.CurrentDomain.BaseDirectory;
        string exe = Path.Combine(Path.Combine(dir, "game files"), "Block Universe.exe");
        if (!File.Exists(exe))
        {
            // Double-clicked inside the zip without extracting it first: Windows
            // copies just this one file to a temp folder and runs it from there.
            bool inZip = dir.StartsWith(Path.GetTempPath(), StringComparison.OrdinalIgnoreCase);
            string msg = inZip
                ? "The game needs to come out of the zip file first:\n\n" +
                  "1. Close this message and the zip window.\n" +
                  "2. Right-click the zip file you downloaded and choose \"Extract All...\", then click \"Extract\".\n" +
                  "3. In the folder that opens, double-click \"Play Block Universe\"."
                : "The \"game files\" folder is missing.\n\n" +
                  "Keep everything in the Block Universe folder together, or download the game again.";
            MessageBox.Show(msg, "Block Universe", MessageBoxButtons.OK, MessageBoxIcon.Information);
            return;
        }
        ProcessStartInfo start = new ProcessStartInfo(exe);
        start.UseShellExecute = false;
        start.WorkingDirectory = Path.GetDirectoryName(exe);
        Process.Start(start);
    }
}
