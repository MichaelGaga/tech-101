# Tech 101

Teaches people what computers are and how to use them, from zero, without the fear.

- **11 ideas lessons**: hidden computers at home, the parts you can touch and can't, the system in charge, apps,
  the home network, web pages, how a photo travels (the seven layers), and staying safe. No jargon.
- **3D pictures**: every part of the laptop, and everything in the living room, can be picked up, turned round with the
  mouse and read about.
- **11 practice lessons** on a pretend computer that fills the screen: pointer, desktop, windows, keyboard, files,
  getting an app, the web, a different make of computer, and what to do when something goes wrong.
- Nothing in practice touches the real computer. **Take a break** is always on the screen, and the keys that would
  drop a learner out by accident (Windows key, Alt+Tab, Alt+F4) work inside practice. Ctrl+Alt+Del is never touched.
- **Stuck for half a minute?** The app offers a short video of that very step, done with a pointer you can see.
- **In English or Shona**: chosen from the menu at the top of the screen.
- **For helpers**: an optional code for leaving practice, text size, and starting again for the next person.

Download `Tech101-Setup.exe` from the Latest release. Progress is kept in `%APPDATA%\Tech 101`.
Tech 101 checks for a newer version when it opens, and installs it when you press **Update now**.

The screens are in `assets/ui` (plain web files, they also open in a browser). The Windows part is in `tech101`.
Lines are read aloud by a British English voice recorded at build time by `tools/make_voices.py` (Piper),
and in Shona by `tools/make_voices_sn.py` (Meta's MMS voice, CC BY-NC 4.0: free to use, not for selling).

## The Shona

`assets/ui/sn.js` has every line of the app, the English and then the Shona. To correct one, change the words after the
colon. It is a first draft and hasn't been checked by a Shona speaker yet. Words that a learner will see on a real
computer, like Start, Save and Wi-Fi, stay in English on purpose. `node tools/strings.js missing` lists any line that
has no Shona yet.

## The short videos

`assets/ui/clips` has one film for each lesson and language, and `marks.js` says which seconds belong to which step.
`assets/ui/hint.js` offers them. They are filmed from the real app: `python tools/make_clips.py film sn p3` films lesson p3 in
Shona, and `python tools/make_clips.py marks` writes the seconds down again. Film a lesson again when its steps, its words or
its look change.

## The 3D pictures

`assets/ui/r3` holds renders of our own models (Blender, `pip install bpy`). `tools/render3d/laptop.py` is the laptop and
`tools/render3d/things.py` is everything else: the living room, the machines, the robot, the house, the restaurant and the
pointer games. `pack.py` and `pack_things.py` turn the renders into the files the app loads. None of them is needed to
build the app.
