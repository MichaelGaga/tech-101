// The whole course. Each lesson: id, title, mins, teaches (one line), does (what the learner does), pic (the everyday comparison).
const COURSE = [
  { part: 'start', name: 'Part 1: Getting comfortable', line: 'Pointing, clicking and moving windows, on a pretend computer that fills the screen. None of it is real, so press anything you like.', groups: [
    { name: 'Finding your way around', lessons: [
      { id: 'p1', title: 'The pointer', mins: 4, teaches: 'Point, click, double-click and drag, with a mouse, a touchpad or a finger.', does: 'Pop balloons, one kind of click at a time.' },
      { id: 'p2', title: 'The desktop', mins: 4, teaches: 'What each part of the first screen is for: the icons, the bar and the Start button.', does: 'Find six things by name, with a hint if you are stuck.' },
      { id: 'p3', title: 'Windows: open, move, shrink, fill, close', mins: 8, teaches: 'A window is a frame with one app inside. You can move it, tuck it away, make it fill the screen, or close it.', does: 'Do all of it for real, on two windows, with a guide beside you.' }] }] },
  { part: 'ideas', name: 'Part 2: The ideas', line: 'What computers are, what is inside, and how they talk to each other.', groups: [
    { name: 'Computers are everywhere', lessons: [
      { id: 'i1', title: 'What is a computer?', mins: 4, teaches: 'A computer takes something in, works it out, and gives something back. Plenty of things at home do that.', does: 'Tap the hidden computers in a living room, then watch one do its three steps.' },
      { id: 'i2', title: 'Big, small and hidden', mins: 4, teaches: 'A phone, a tablet, a laptop and a car all have the same parts inside. Only the shape and the job change.', does: 'Compare four machines, then pick the right one for each job.' }] },
    { name: 'What is inside', lessons: [
      { id: 'i3', title: 'The parts you can touch', mins: 5, teaches: 'Hardware is every part you could drop on your foot: screen, keyboard, battery, and the chip that does the thinking.', does: 'Look inside a laptop, then put it back together.' },
      { id: 'i4', title: 'The desk and the cupboard', mins: 5, teaches: 'Memory is the desk: what you are using now. Storage is the cupboard: what is kept when the power is off.', does: 'Fill the desk until it slows down, then save a letter before the lights go out.' },
      { id: 'i5', title: 'The parts you can\u2019t touch', mins: 4, teaches: 'Software is a list of instructions. The computer follows it exactly, and has no ideas of its own.', does: 'Run a tea-making robot, see what goes wrong, and mend its instructions.' },
      { id: 'i6', title: 'The one in charge', mins: 5, teaches: 'The operating system runs the place: it starts apps, shares out the screen and sound, and keeps your files in order. Windows, macOS, Android and iOS are four of them.', does: 'Work the front desk. Apps come and ask for things, and you decide who gets what.', peek: { title: 'Want to look deeper? The kernel', mins: 1, text: 'One picture and three sentences, and it can be skipped. Think of a restaurant. Apps are the diners, the operating system is the staff, and the kernel is the head chef: the only one allowed to touch the stove.' } },
      { id: 'i7', title: 'Apps', mins: 4, teaches: 'App, program and application all mean the same thing: a tool that does one job for you.', does: 'See what a phone replaced, then sort apps, websites and operating systems.' }] },
    { name: 'How computers talk', lessons: [
      { id: 'i8', title: 'Wi-Fi is not the internet', mins: 5, teaches: 'Wi-Fi is the link to the box in your house. The internet is everything past that box.', does: 'Break a house on purpose, and work out what stopped and what still works.' },
      { id: 'i9', title: 'Where a web page comes from', mins: 4, teaches: 'A web page lives on somebody else\u2019s computer. You ask for it by its address, and a copy comes back.', does: 'Follow one request there and back, and spot where it can get stuck.' },
      { id: 'i10', title: 'How a photo gets to a friend', mins: 6, layers: true, teaches: 'Sending is seven small jobs, one after the other. The friend\u2019s phone does the same seven backwards.', does: 'Walk a photo down the seven steps, and up again at the other end.' },
      { id: 'i11', title: 'Staying safe without worrying', mins: 5, added: true, teaches: 'Good passwords, why updates matter, and the three signs of a scam message.', does: 'Take a fake message apart, then pick the fakes out of a pile.' }] }] },
  { part: 'practice', name: 'Part 3: More practice', line: 'Back to the pretend computer, for typing, files, apps and the web.', groups: [
    { name: 'Getting things done', lessons: [
      { id: 'p4', title: 'Two things at once', mins: 5, teaches: 'Apps stay open behind each other. Switching does not lose anything.', does: 'Put a recipe and a note side by side, and copy from one to the other.' },
      { id: 'p5', title: 'The keyboard', mins: 6, teaches: 'The few keys that do most of the work, and the two that undo a mistake.', does: 'Try each key, mend a badly typed note, then undo a mistake.' },
      { id: 'p6', title: 'Files and folders', mins: 7, teaches: 'Where a thing goes when you save it, how to find it again, and how to get it back from the bin.', does: 'Save a letter, lose it, find it, bin it and rescue it.' },
      { id: 'p7', title: 'Getting a new app', mins: 6, teaches: 'Finding it, checking it is the real one, what loading and installing mean, and how to remove it.', does: 'Install a pretend app, open it, update it and take it off again.' },
      { id: 'p8', title: 'The web', mins: 6, teaches: 'The address bar, tabs, going back, and telling a search result from an advert.', does: 'Look up a bus on a pretend web, and use two tabs.' }] },
    { name: 'On your own', lessons: [
      { id: 'p9', title: 'Same thing, different computer', mins: 5, teaches: 'Windows, Mac and phones do the same jobs with the buttons in different places.', does: 'Repeat what you know with the buttons on the other side.' },
      { id: 'p10', title: 'When something goes wrong', mins: 6, teaches: 'Frozen apps, alarming pop-ups, and why turning it off and on again works.', does: 'Break the pretend computer on purpose, then fix it.' },
      { id: 'p11', title: 'One real job, no hints', mins: 8, teaches: 'That you can do this now.', does: 'Write a note, save it, close everything, open it again. The guide only speaks if you ask.' }] }] }
];
// tour: it happens on the pretend computer. The others are ideas lessons.
const ALL = COURSE.flatMap(p => p.groups.flatMap(g => g.lessons.map(l => ({ ...l, part: p.part, tour: l.id[0] === 'p' }))));

// The seven layers in plain words, top to bottom.
const LAYERS = [
  ['You press Send', 'The app you are using takes the photo.', 'Application'],
  ['Wrap it', 'It is put in a form both phones can read, and locked.', 'Presentation'],
  ['Say hello', 'The two ends agree to talk, and keep the line open.', 'Session'],
  ['Cut and number', 'The photo is cut into numbered pieces, so none goes missing.', 'Transport'],
  ['Write the address', 'Each piece gets the address it is going to.', 'Network'],
  ['Hand it next door', 'Your phone passes the pieces to the box in your house.', 'Data link'],
  ['Off it goes', 'Radio waves, or light down a cable. Just signals now.', 'Physical']
];

// Lesson 1
const ROOM_FACTS = {
  phone: [1, 'The phone', 'A full computer that fits in your pocket. It does more than the computers that filled whole rooms years ago.', ['Nearly the whole front is glass that can feel where your finger is.', 'If it ever freezes, turn it off and on again with the button on its side. That fixes a lot.']],
  tv: [1, 'The TV', 'A new TV is a computer with a very big screen. That is why it has apps, and why it sometimes wants an update.', ['Behind the glass are millions of tiny lights, just like in a laptop screen.', 'If it gets stuck, switch it off at the wall, wait a minute, and switch it on again.']],
  microwave: [1, 'The microwave', 'A tiny one. It reads the buttons, counts down the time, and turns the heat off for you.', ['The door is full of tiny holes. You can see in, but the waves that heat the food can\u2019t get out.', 'It heats in patches. Stop halfway, give the food a stir, and it warms up evenly.']],
  washer: [1, 'The washing machine', 'It feels how heavy the load is, works out how much water to use, and keeps track of every step.', ['Behind the round window is a drum with hundreds of small holes that let the water out.', 'If it stops and shows a letter and a number, it is telling you what is wrong. The booklet says what it means.']],
  car: [1, 'The car', 'Not one computer but dozens. They look after the brakes, the engine and the beep when you reverse.', ['Small sensors at the wheels tell the computers how fast each one is turning.', 'When a light comes on behind the steering wheel, a computer has noticed something. Red means stop as soon as it is safe.']],
  card: [1, 'The bank card', 'This one surprises people. That little gold square is a computer. The shop\u2019s machine gives it power for a second, and it answers.', ['The gold square is the chip. The curved lines mean you can pay by holding the card near the machine.', 'Your bank will never ask for your secret number. Keep it to yourself.']],
  lamp: [0, 'The lamp', 'No computer here. The switch lets the power through, or it doesn\u2019t. Nothing gets worked out.', ['Pull the cord, and two bits of metal touch inside. That is all a switch does.', 'You can buy light bulbs that do have a tiny computer inside. Those can be turned on from a phone.']],
  kettle: [0, 'The kettle', 'Not this one. It sits on the stove and gets hot. Some electric kettles do have a small computer inside.', ['Heat goes in at the bottom, and steam comes out at the top. Nothing in between is thinking.', 'Many electric kettles turn themselves off with a strip of metal that bends when the steam reaches it.']],
  book: [0, 'The books', 'No. A book holds a lot, but it can\u2019t do anything with it.', ['Hundreds of pages, and every one stays exactly as it was printed.', 'One phone can hold thousands of books like these.']],
  cat: [0, 'The cat', 'Definitely not. Takes food in, gives nothing back.', ['Ears that turn towards every sound. Nobody had to program that.', 'Many cats do carry a chip as small as a grain of rice under the skin. It only holds a number, so a lost cat can get home.']]
};
const THREE = {
  microwave: ['You press 2 minutes', 'It counts down, and keeps the heat on until zero', 'Hot soup, and a beep'],
  phone: ['You tap Mum\u2019s name', 'It finds her number and asks the network to connect you', 'Her phone rings'],
  card: ['You tap it on the shop\u2019s machine', 'It proves the card is really yours, using a secret code', 'The machine says Approved'],
  washer: ['You load it and press Start', 'It weighs the clothes and works out the water', 'Clean clothes, and a little tune']
};
const CHECKS = [
  { q: 'A thermostat turns the heating on when the room gets cold. Computer or not?', a: ['It could well be one', 'No, it has no screen'], right: 0, why: 'It takes in the temperature, works out whether that is too cold, and turns the heat on. A screen is nice to have, but it isn\u2019t what makes a computer. (Very old ones did it with a strip of metal.)' },
  { q: 'What does every computer do in the middle, between taking in and giving back?', a: ['It goes on the internet', 'It works something out'], right: 1, why: 'Working things out is the whole job. Lots of computers never go near the internet. Your microwave doesn\u2019t.' },
  { q: 'You press the wrong button on a computer. What is most likely?', a: ['It is broken now', 'Nothing much, and you can go back'], right: 1, why: 'Computers are built for people who press the wrong thing, because everybody does. Before anything serious, they nearly always ask you first.' }
];
