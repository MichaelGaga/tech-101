# PyInstaller recipe for the installed app (a folder with Tech101.exe). Run "Build EXE.bat" rather than this.
EXCLUDES = ["tkinter", "pytest", "PIL", "numpy"] + [f"PySide6.{m}" for m in (
    "Qt3DAnimation", "Qt3DCore", "Qt3DExtras", "Qt3DInput", "Qt3DLogic", "Qt3DRender", "QtBluetooth", "QtCharts",
    "QtDataVisualization", "QtGraphs", "QtNfc", "QtSensors", "QtSerialPort", "QtSql", "QtTest", "QtDesigner",
    "QtHelp", "QtLocation", "QtRemoteObjects", "QtScxml", "QtSpatialAudio", "QtStateMachine", "QtUiTools",
    "QtHttpServer", "QtQuick3D", "QtPdf", "QtTextToSpeech", "QtMultimedia")]

a = Analysis(["run.py"], datas=[("assets", "assets")], hiddenimports=["tech101.selftest"], excludes=EXCLUDES)
pyz = PYZ(a.pure)
exe = EXE(pyz, a.scripts, [], exclude_binaries=True, name="Tech101", icon="assets/icon.ico", console=False)
coll = COLLECT(exe, a.binaries, a.datas, name="Tech101")
